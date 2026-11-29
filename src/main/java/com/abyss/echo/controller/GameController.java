package com.abyss.echo.controller;

import com.abyss.echo.entity.PlayerSave;
import com.abyss.echo.entity.User;
import com.abyss.echo.entity.auth.AuthSession;
import com.abyss.echo.dto.LoginForm;
import com.abyss.echo.dto.RegisterForm;
import com.abyss.echo.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.validation.BindingResult;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;

@Controller
public class GameController {

    private static final String SESSION_AUTH_KEY = "authUser";
    private final UserService userService;

    public GameController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/")
    public String loginPage() {
        return "login";
    }

    @PostMapping("/login")
    public String login(@Valid @ModelAttribute("loginForm") LoginForm form,
                        BindingResult bindingResult, HttpServletRequest request, Model model) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("loginError", "帳號或密碼錯誤");
            return "login";
        }

        User user;
        try {
            user = userService.authenticate(form.getUsername(), form.getPassword());
        } catch (IllegalStateException ex) {
            model.addAttribute("loginError", "此帳號需要重新註冊");
            return "login";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("loginError", "帳號或密碼錯誤");
            return "login";
        }

        HttpSession session = request.getSession();
        request.changeSessionId();
        PlayerSave playerSave = userService.getOrCreatePlayerSave(user);

        session.setAttribute(SESSION_AUTH_KEY, new AuthSession(user.getId(), user.getUsername()));
        session.setAttribute("playerSave", playerSave);
        return "loading";
    }

    @PostMapping("/register")
    public String register(@Valid @ModelAttribute("registerForm") RegisterForm form,
                           BindingResult bindingResult, Model model) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("registerError", bindingResult.getFieldError().getDefaultMessage());
            return "login";
        }

        try {
            userService.register(form.getUsername(), form.getPassword(), form.getConfirmPassword());
        } catch (IllegalArgumentException ex) {
            model.addAttribute("registerError", ex.getMessage());
            return "login";
        }
        model.addAttribute("registerSuccess", "註冊成功，請使用新帳號登入");
        return "login";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        if (session != null) {
            session.invalidate();
        }
        return "redirect:/";
    }

    @GetMapping("/home")
    public String homePage(HttpSession session, Model model) {
        AuthSession authSession = getAuthSession(session);
        if (authSession == null) {
            return "redirect:/";
        }

        PlayerSave playerSave = getPlayerSave(session, authSession);
        model.addAttribute("playerName", authSession.getUsername());
        model.addAttribute("hasSavedGame", playerSave.getId() != null);
        model.addAttribute("currentWave", playerSave.getCurrentWave());
        model.addAttribute("gold", playerSave.getGold());
        model.addAttribute("version", "v1.0");
        return "home";
    }

    @GetMapping("/intro")
    public String introPage(HttpSession session, Model model) {
        AuthSession authSession = getAuthSession(session);
        if (authSession == null) {
            return "redirect:/";
        }

        PlayerSave playerSave = getPlayerSave(session, authSession);
        model.addAttribute("playerName", authSession.getUsername());
        model.addAttribute("hasSavedGame", playerSave.getId() != null);
        model.addAttribute("version", "v1.0");
        return "intro";
    }

    @GetMapping("/game")
    public String gamePage(HttpSession session) {
        AuthSession authSession = getAuthSession(session);
        if (authSession == null) {
            return "redirect:/";
        }
        return "game";
    }

    @PostMapping("/home/new")
    public String startNewGame(HttpSession session) {
        AuthSession authSession = getAuthSession(session);
        if (authSession == null) {
            return "redirect:/";
        }

        User user = userService.findUserByUsername(authSession.getUsername());
        PlayerSave playerSave = userService.resetPlayerSave(user);
        session.setAttribute("playerSave", playerSave);
        return "redirect:/game";
    }

    private AuthSession getAuthSession(HttpSession session) {
        return session == null ? null : (AuthSession) session.getAttribute(SESSION_AUTH_KEY);
    }

    private PlayerSave getPlayerSave(HttpSession session, AuthSession authSession) {
        PlayerSave playerSave = session == null ? null : (PlayerSave) session.getAttribute("playerSave");
        if (playerSave == null) {
            User user = userService.findUserByUsername(authSession.getUsername());
            playerSave = userService.getOrCreatePlayerSave(user);
            session.setAttribute("playerSave", playerSave);
        }
        return playerSave;
    }
}
