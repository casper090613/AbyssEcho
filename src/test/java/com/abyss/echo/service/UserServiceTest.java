package com.abyss.echo.service;

import com.abyss.echo.entity.User;
import com.abyss.echo.repository.PlayerSaveRepository;
import com.abyss.echo.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserServiceTest {

    private UserRepository userRepository;
    private UserService userService;
    private BCryptPasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, mock(PlayerSaveRepository.class), passwordEncoder);
    }

    @Test
    void registerStoresBcryptHash() {
        when(userRepository.findByUsername("raven")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User user = userService.register("raven", "safePass123", "safePass123");

        assertNotEquals("safePass123", user.getPasswordHash());
        assertEquals(60, user.getPasswordHash().length());
        assertTrue(passwordEncoder.matches("safePass123", user.getPasswordHash()));
    }

    @Test
    void registerRejectsExistingUsername() {
        when(userRepository.findByUsername("raven")).thenReturn(Optional.of(new User("raven")));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> userService.register("raven", "safePass123", "safePass123"));

        assertEquals("玩家名稱已存在", exception.getMessage());
    }

    @Test
    void missingUsernameAndWrongPasswordHaveSameError() {
        when(userRepository.findByUsername("missing")).thenReturn(Optional.empty());
        User existing = new User("raven");
        existing.setPasswordHash(passwordEncoder.encode("safePass123"));
        when(userRepository.findByUsername("raven")).thenReturn(Optional.of(existing));

        IllegalArgumentException missingUser = assertThrows(
                IllegalArgumentException.class,
                () -> userService.authenticate("missing", "safePass123"));
        IllegalArgumentException wrongPassword = assertThrows(
                IllegalArgumentException.class,
                () -> userService.authenticate("raven", "wrongPass123"));

        assertEquals("帳號或密碼錯誤", missingUser.getMessage());
        assertEquals(missingUser.getMessage(), wrongPassword.getMessage());
    }

    @Test
    void authenticatesMatchingPassword() {
        User existing = new User("raven");
        existing.setPasswordHash(passwordEncoder.encode("safePass123"));
        when(userRepository.findByUsername("raven")).thenReturn(Optional.of(existing));

        assertEquals(existing, userService.authenticate("raven", "safePass123"));
    }

    @Test
    void locksUsernameAfterFiveFailedAttempts() {
        User existing = new User("raven");
        existing.setPasswordHash(passwordEncoder.encode("safePass123"));
        when(userRepository.findByUsername("raven")).thenReturn(Optional.of(existing));

        for (int attempt = 0; attempt < 5; attempt += 1) {
            assertThrows(IllegalArgumentException.class,
                    () -> userService.authenticate("raven", "wrongPass123"));
        }
        assertThrows(IllegalArgumentException.class,
                () -> userService.authenticate("raven", "safePass123"));

        verify(userRepository, times(5)).findByUsername("raven");
    }

    @Test
    void successfulLoginResetsFailedAttemptCount() {
        User existing = new User("raven");
        existing.setPasswordHash(passwordEncoder.encode("safePass123"));
        when(userRepository.findByUsername("raven")).thenReturn(Optional.of(existing));

        for (int attempt = 0; attempt < 4; attempt += 1) {
            assertThrows(IllegalArgumentException.class,
                    () -> userService.authenticate("raven", "wrongPass123"));
        }
        assertEquals(existing, userService.authenticate("raven", "safePass123"));
        for (int attempt = 0; attempt < 4; attempt += 1) {
            assertThrows(IllegalArgumentException.class,
                    () -> userService.authenticate("raven", "wrongPass123"));
        }
        assertEquals(existing, userService.authenticate("raven", "safePass123"));
    }

    @Test
    void accountWithoutPasswordHashRequiresReregistration() {
        when(userRepository.findByUsername("legacy")).thenReturn(Optional.of(new User("legacy")));

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> userService.authenticate("legacy", "safePass123"));

        assertEquals("此帳號需要重新註冊", exception.getMessage());
    }
}
