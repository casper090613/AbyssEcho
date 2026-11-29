package com.abyss.echo.service;

import com.abyss.echo.dto.SaveRequest;
import com.abyss.echo.dto.SaveResponse;
import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class SaveServiceTest {

    private StubUserService userService;
    private SaveService saveService;
    private User user;
    private PlayerSave playerSave;

    @BeforeEach
    void setUp() {
        user = new User("raven");
        playerSave = new PlayerSave();
        playerSave.setUser(user);
        playerSave.setName("raven");
        userService = new StubUserService(user, playerSave);
        saveService = new SaveService(userService, new ObjectMapper());
    }

    @Test
    void rejectsInvalidSaveValuesAndJson() {
        SaveRequest invalidWave = request(16, 16, 50, 20, "{}");
        SaveRequest invalidJson = request(2, 2, 50, 20, "{\"wave\":");

        assertThrows(IllegalArgumentException.class, () -> saveService.save("raven", invalidWave));
        assertThrows(IllegalArgumentException.class, () -> saveService.save("raven", invalidJson));
    }

    @Test
    void maxWaveReachedCannotDecrease() {
        playerSave.setMaxWaveReached(8);

        SaveResponse response = saveService.save("raven", request(5, 5, 100, 18, "{}"));

        assertEquals(8, response.getMaxWaveReached());
    }

    @Test
    void savesAndLoadsSaveData() {
        SaveResponse saved = saveService.save("raven", request(3, 4, 250, 17, "{\"level\":3}"));
        SaveResponse loaded = saveService.load("raven");

        assertEquals(3, loaded.getCurrentWave());
        assertEquals(4, loaded.getMaxWaveReached());
        assertEquals(250, loaded.getGold());
        assertEquals(17, loaded.getBaseHp());
        assertEquals("{\"level\":3}", loaded.getGameData());
        assertNotNull(saved.getUpdatedAt());
        assertEquals(saved.getUpdatedAt(), loaded.getUpdatedAt());
    }

    private SaveRequest request(int currentWave, int maxWaveReached, int gold, int baseHp, String gameData) {
        SaveRequest request = new SaveRequest();
        request.setCurrentWave(currentWave);
        request.setMaxWaveReached(maxWaveReached);
        request.setGold(gold);
        request.setBaseHp(baseHp);
        request.setGameData(gameData);
        return request;
    }

    private static class StubUserService extends UserService {

        private final User user;
        private final PlayerSave playerSave;

        private StubUserService(User user, PlayerSave playerSave) {
            super(null, null, null);
            this.user = user;
            this.playerSave = playerSave;
        }

        @Override
        public User findUserByUsername(String username) {
            if (!user.getUsername().equals(username)) {
                throw new IllegalArgumentException("找不到使用者");
            }
            return user;
        }

        @Override
        public PlayerSave getOrCreatePlayerSave(User requestedUser) {
            return playerSave;
        }

        @Override
        public PlayerSave savePlayerSave(PlayerSave requestedSave, User requestedUser) {
            return requestedSave;
        }
    }
}
