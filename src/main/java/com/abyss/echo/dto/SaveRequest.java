package com.abyss.echo.dto;

public class SaveRequest {

    private Integer currentWave;
    private Integer maxWaveReached;
    private Integer gold;
    private Integer baseHp;
    private String gameData;

    public Integer getCurrentWave() {
        return currentWave;
    }

    public void setCurrentWave(Integer currentWave) {
        this.currentWave = currentWave;
    }

    public Integer getMaxWaveReached() {
        return maxWaveReached;
    }

    public void setMaxWaveReached(Integer maxWaveReached) {
        this.maxWaveReached = maxWaveReached;
    }

    public Integer getGold() {
        return gold;
    }

    public void setGold(Integer gold) {
        this.gold = gold;
    }

    public Integer getBaseHp() {
        return baseHp;
    }

    public void setBaseHp(Integer baseHp) {
        this.baseHp = baseHp;
    }

    public String getGameData() {
        return gameData;
    }

    public void setGameData(String gameData) {
        this.gameData = gameData;
    }
}
