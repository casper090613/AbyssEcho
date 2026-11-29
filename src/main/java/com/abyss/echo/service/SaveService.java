package com.abyss.echo.service;

import com.abyss.echo.dto.SaveRequest;
import com.abyss.echo.dto.SaveResponse;
import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class SaveService {

    private final UserService userService;
    private final ObjectMapper objectMapper;

    public SaveService(UserService userService, ObjectMapper objectMapper) {
        this.userService = userService;
        this.objectMapper = objectMapper;
    }

    public SaveResponse load(String username) {
        User user = userService.findUserByUsername(username);
        PlayerSave playerSave = userService.getOrCreatePlayerSave(user);
        return toResponse(playerSave);
    }

    public SaveResponse save(String username, SaveRequest request) {
        validate(request);

        User user = userService.findUserByUsername(username);
        PlayerSave playerSave = userService.getOrCreatePlayerSave(user);
        playerSave.setCurrentWave(request.getCurrentWave());
        playerSave.setMaxWaveReached(Math.max(playerSave.getMaxWaveReached(), request.getMaxWaveReached()));
        playerSave.setGold(request.getGold());
        playerSave.setBaseHp(request.getBaseHp());
        playerSave.setGameData(request.getGameData());
        playerSave.setUpdatedAt(LocalDateTime.now());
        return toResponse(userService.savePlayerSave(playerSave, user));
    }

    private void validate(SaveRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("存檔資料不可為空");
        }
        Integer currentWave = request.getCurrentWave();
        Integer maxWaveReached = request.getMaxWaveReached();
        if (currentWave == null || currentWave < 1 || currentWave > 15) {
            throw new IllegalArgumentException("目前波數必須介於 1 到 15");
        }
        if (maxWaveReached == null || maxWaveReached < 1 || maxWaveReached > 15) {
            throw new IllegalArgumentException("最高波數必須介於 1 到 15");
        }
        if (maxWaveReached < currentWave) {
            throw new IllegalArgumentException("最高波數不可小於目前波數");
        }
        if (request.getGold() == null || request.getGold() < 0 || request.getGold() > 999999) {
            throw new IllegalArgumentException("金幣數量必須介於 0 到 999999");
        }
        if (request.getBaseHp() == null || request.getBaseHp() < 0 || request.getBaseHp() > 20) {
            throw new IllegalArgumentException("基地生命值必須介於 0 到 20");
        }
        String gameData = request.getGameData();
        if (gameData == null) {
            throw new IllegalArgumentException("遊戲資料必須是合法 JSON");
        }
        if (gameData.length() > 50000) {
            throw new IllegalArgumentException("遊戲資料不可超過 50000 字元");
        }
        try {
            JsonNode parsed = objectMapper.reader()
                    .with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                    .readTree(gameData);
            if (parsed == null) {
                throw new IllegalArgumentException("遊戲資料必須是合法 JSON");
            }
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("遊戲資料必須是合法 JSON");
        }
    }

    private SaveResponse toResponse(PlayerSave playerSave) {
        return new SaveResponse(
                playerSave.getCurrentWave(),
                playerSave.getMaxWaveReached(),
                playerSave.getGold(),
                playerSave.getBaseHp(),
                playerSave.getGameData(),
                playerSave.getUpdatedAt());
    }
}
