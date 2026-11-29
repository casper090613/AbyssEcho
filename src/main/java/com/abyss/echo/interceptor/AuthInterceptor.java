package com.abyss.echo.interceptor;

import com.abyss.echo.entity.auth.AuthSession;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private static final String AUTH_SESSION_KEY = "authUser";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        HttpSession session = request.getSession(false);
        if (session == null) {
            response.sendRedirect("/");
            return false;
        }
        AuthSession authSession = (AuthSession) session.getAttribute(AUTH_SESSION_KEY);
        if (authSession == null) {
            response.sendRedirect("/");
            return false;
        }
        return true;
    }
}
