package com.abyss.echo.interceptor;

import com.abyss.echo.entity.auth.AuthSession;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private static final String AUTH_SESSION_KEY = "authUser";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        HttpSession session = request.getSession(false);
        if (session == null) {
            reject(request, response);
            return false;
        }
        AuthSession authSession = (AuthSession) session.getAttribute(AUTH_SESSION_KEY);
        if (authSession == null) {
            reject(request, response);
            return false;
        }
        return true;
    }

    private void reject(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String servletPath = request.getServletPath();
        if ("/api".equals(servletPath) || servletPath.startsWith("/api/")) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setCharacterEncoding("UTF-8");
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"未登入\"}");
        } else {
            response.sendRedirect("/");
        }
    }
}
