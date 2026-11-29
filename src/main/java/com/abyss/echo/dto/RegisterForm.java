package com.abyss.echo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class RegisterForm {

    @NotBlank(message = "玩家名稱不可為空")
    @Size(min = 3, max = 20, message = "玩家名稱需為 3 至 20 個字")
    private String username;

    @NotBlank(message = "密碼不可為空")
    @Size(min = 8, max = 64, message = "密碼需為 8 至 64 個字")
    private String password;

    @NotBlank(message = "請確認密碼")
    @Size(min = 8, max = 64, message = "確認密碼需為 8 至 64 個字")
    private String confirmPassword;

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

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }
}
