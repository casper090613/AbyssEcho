package com.abyss.echo.dto;

import java.time.LocalDateTime;

public class SaveResponse {

    private final Integer currentWave;
    private final Integer maxWaveReached;
    private final Integer gold;
    private final Integer baseHp;
    private final String gameData;
    private final LocalDateTime updatedAt;

    public SaveResponse(Integer currentWave, Integer maxWaveReached, Integer gold, Integer baseHp,
                        String gameData, LocalDateTime updatedAt) {
        this.currentWave = currentWave;
        this.maxWaveReached = maxWaveReached;
        this.gold = gold;
        this.baseHp = baseHp;
        this.gameData = gameData;
        this.updatedAt = updatedAt;
    }

    public Integer getCurrentWave() {
        return currentWave;
    }

    public Integer getMaxWaveReached() {
        return maxWaveReached;
    }

    public Integer getGold() {
        return gold;
    }

    public Integer getBaseHp() {
        return baseHp;
    }

    public String getGameData() {
        return gameData;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
