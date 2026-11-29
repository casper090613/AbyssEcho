package com.abyss.echo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class GameConfig {

    @Value("${game.max-stage:5}")
    private int maxStage;

    @Value("${game.max-sanity:100}")
    private int maxSanity;

    @Value("${game.start-hp:100}")
    private int startHp;

    @Value("${game.start-attack:10}")
    private int startAttack;

    @Value("${game.start-defense:5}")
    private int startDefense;

    @Value("${game.start-gold:20}")
    private int startGold;

    public int getMaxStage() {
        return maxStage;
    }

    public int getMaxSanity() {
        return maxSanity;
    }

    public int getStartHp() {
        return startHp;
    }

    public int getStartAttack() {
        return startAttack;
    }

    public int getStartDefense() {
        return startDefense;
    }

    public int getStartGold() {
        return startGold;
    }

    public boolean isBossStage(int currentStage) {
        return currentStage >= maxStage;
    }

    public int getBossHp() {
        return Math.max(startHp * 2, startHp + 80);
    }

    public int getBossAttack() {
        return Math.max(startAttack + 12, startAttack * 2);
    }

    public int getBossDefense() {
        return Math.max(startDefense + 4, startDefense);
    }

    public int getBossGoldReward() {
        return Math.max(startGold * 10, 150);
    }
}
