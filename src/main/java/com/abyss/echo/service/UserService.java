package com.abyss.echo.service;

import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.abyss.echo.repository.PlayerSaveRepository;
import com.abyss.echo.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
public class UserService {

    private static final int MAX_LOGIN_FAILURES = 5;
    private static final long LOGIN_LOCK_SECONDS = 5 * 60;

    private final UserRepository userRepository;
    private final PlayerSaveRepository playerSaveRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final ConcurrentMap<String, LoginAttempt> loginAttempts = new ConcurrentHashMap<>();

    private record LoginAttempt(int failedAttempts, Instant lockedUntil) {
    }

    public UserService(UserRepository userRepository, PlayerSaveRepository playerSaveRepository,
                       BCryptPasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.playerSaveRepository = playerSaveRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User register(String username, String password, String confirmPassword) {
        if (!password.equals(confirmPassword)) {
            throw new IllegalArgumentException("密碼確認不相符");
        }
        if (userRepository.findByUsername(username).isPresent()) {
            throw new IllegalArgumentException("玩家名稱已存在");
        }

        User user = new User(username);
        user.setPasswordHash(passwordEncoder.encode(password));
        return userRepository.save(user);
    }

    public User authenticate(String username, String password) {
        if (username == null || password == null) {
            throw new IllegalArgumentException("帳號或密碼錯誤");
        }
        if (isLoginLocked(username)) {
            throw new IllegalArgumentException("帳號或密碼錯誤");
        }

        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            recordLoginFailure(username);
            throw new IllegalArgumentException("帳號或密碼錯誤");
        }
        if (user.getPasswordHash() == null) {
            recordLoginFailure(username);
            throw new IllegalStateException("此帳號需要重新註冊");
        }
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            recordLoginFailure(username);
            throw new IllegalArgumentException("帳號或密碼錯誤");
        }
        loginAttempts.remove(username);
        return user;
    }

    private boolean isLoginLocked(String username) {
        LoginAttempt attempt = loginAttempts.get(username);
        if (attempt == null || attempt.lockedUntil() == null) {
            return false;
        }
        if (Instant.now().isBefore(attempt.lockedUntil())) {
            return true;
        }
        loginAttempts.remove(username, attempt);
        return false;
    }

    private void recordLoginFailure(String username) {
        loginAttempts.compute(username, (key, previous) -> {
            Instant now = Instant.now();
            if (previous != null && previous.lockedUntil() != null
                    && now.isBefore(previous.lockedUntil())) {
                return previous;
            }

            int failedAttempts = previous == null || previous.lockedUntil() != null
                    ? 1
                    : previous.failedAttempts() + 1;
            Instant lockedUntil = failedAttempts >= MAX_LOGIN_FAILURES
                    ? now.plusSeconds(LOGIN_LOCK_SECONDS)
                    : null;
            return new LoginAttempt(failedAttempts, lockedUntil);
        });
    }

    public User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("找不到使用者"));
    }

    public Optional<PlayerSave> findSaveByUser(User user) {
        return playerSaveRepository.findByUserId(user.getId());
    }

    public PlayerSave createDefaultPlayerSave(User user) {
        PlayerSave playerSave = new PlayerSave();
        playerSave.setName(user.getUsername());
        playerSave.setCurrentWave(1);
        playerSave.setMaxWaveReached(1);
        playerSave.setGold(100);
        playerSave.setBaseHp(20);
        playerSave.setGameData("{}");
        playerSave.setUpdatedAt(LocalDateTime.now());
        playerSave.setUser(user);
        return playerSaveRepository.save(playerSave);
    }

    public PlayerSave getOrCreatePlayerSave(User user) {
        return findSaveByUser(user).orElseGet(() -> createDefaultPlayerSave(user));
    }

    public PlayerSave savePlayerSave(PlayerSave playerSave, User user) {
        if (playerSave == null) {
            throw new IllegalArgumentException("沒有有效的遊戲存檔");
        }
        if (playerSave.getUser() == null || !playerSave.getUser().getId().equals(user.getId())) {
            playerSave.setUser(user);
        }
        return playerSaveRepository.save(playerSave);
    }

    public PlayerSave loadPlayerSave(User user) {
        return findSaveByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("找不到您的存檔"));
    }

    public PlayerSave resetPlayerSave(User user) {
        PlayerSave playerSave = findSaveByUser(user).orElseGet(() -> {
            PlayerSave save = new PlayerSave();
            save.setUser(user);
            return save;
        });
        playerSave.setName(user.getUsername());
        playerSave.setCurrentWave(1);
        playerSave.setMaxWaveReached(1);
        playerSave.setGold(100);
        playerSave.setBaseHp(20);
        playerSave.setGameData("{}");
        playerSave.setUpdatedAt(LocalDateTime.now());
        return playerSaveRepository.save(playerSave);
    }
}
