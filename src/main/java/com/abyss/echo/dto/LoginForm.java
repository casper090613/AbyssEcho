package com.abyss.echo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LoginForm {

    @NotBlank(message = "帳號或密碼錯誤")
    @Size(min = 3, max = 20, message = "帳號或密碼錯誤")
    private String username;

    @NotBlank(message = "帳號或密碼錯誤")
    @Size(min = 8, max = 64, message = "帳號或密碼錯誤")
    private String password;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
