package com.abyss.echo.entity.auth;

import com.abyss.echo.entity.User;

import java.io.Serializable;

public class AuthSession implements Serializable {
    private static final long serialVersionUID = 1L;

    private Long userId;
    private String username;

    public AuthSession() {
    }

    public AuthSession(Long userId, String username) {
        this.userId = userId;
        this.username = username;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }
}
