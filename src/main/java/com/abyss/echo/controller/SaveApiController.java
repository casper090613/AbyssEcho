package com.abyss.echo.controller;

import com.abyss.echo.dto.SaveRequest;
import com.abyss.echo.dto.SaveResponse;
import com.abyss.echo.entity.auth.AuthSession;
import com.abyss.echo.service.SaveService;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class SaveApiController {

    private static final String AUTH_SESSION_KEY = "authUser";
    private final SaveService saveService;

    public SaveApiController(SaveService saveService) {
        this.saveService = saveService;
    }

    @GetMapping("/api/save")
    public SaveResponse load(HttpSession session) {
        return saveService.load(getUsername(session));
    }

    @PostMapping(value = "/api/save", consumes = MediaType.APPLICATION_JSON_VALUE)
    public SaveResponse save(@RequestBody SaveRequest request, HttpSession session) {
        return saveService.save(getUsername(session), request);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleInvalidSave(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleInvalidJson(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", "請提供有效的 JSON 存檔資料"));
    }

    private String getUsername(HttpSession session) {
        AuthSession authSession = (AuthSession) session.getAttribute(AUTH_SESSION_KEY);
        return authSession.getUsername();
    }
}
