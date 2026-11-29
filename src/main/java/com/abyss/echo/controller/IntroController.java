package com.abyss.echo.controller;

import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.abyss.echo.entity.auth.AuthSession;
import com.abyss.echo.service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;

@Controller
public class IntroController {

    private static final String SESSION_AUTH_KEY = "authUser";
    private final UserService userService;

    public IntroController(UserService userService) {
        this.userService = userService;
    }

    private AuthSession getAuthSession(HttpSession session) {
        if (session == null) {
            return null;
        }
        return (AuthSession) session.getAttribute(SESSION_AUTH_KEY);
    }

    private PlayerSave getPlayerSave(HttpSession session, AuthSession authSession) {
        PlayerSave playerSave = session == null ? null : (PlayerSave) session.getAttribute("playerSave");
        if (playerSave == null && authSession != null) {
            User user = userService.findUserByUsername(authSession.getUsername());
            playerSave = userService.getOrCreatePlayerSave(user);
            if (session != null) {
                session.setAttribute("playerSave", playerSave);
            }
        }
        return playerSave;
    }
}
