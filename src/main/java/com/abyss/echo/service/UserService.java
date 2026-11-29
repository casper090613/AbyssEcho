package com.abyss.echo.service;

import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.abyss.echo.repository.PlayerSaveRepository;
import com.abyss.echo.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PlayerSaveRepository playerSaveRepository;
    private final BCryptPasswordEncoder passwordEncoder;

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
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("帳號或密碼錯誤"));
        if (user.getPasswordHash() == null) {
            throw new IllegalStateException("此帳號需要重新註冊");
        }
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("帳號或密碼錯誤");
        }
        return user;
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
