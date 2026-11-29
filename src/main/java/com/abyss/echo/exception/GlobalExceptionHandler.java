package com.abyss.echo.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.http.HttpStatus;

@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleResourceNotFound(ResourceNotFoundException ex, HttpServletRequest request, Model model) {
        logger.warn("Resource not found: {} at {}", ex.getMessage(), request.getRequestURI());
        model.addAttribute("errorTitle", "資源未找到");
        model.addAttribute("errorMessage", ex.getMessage());
        model.addAttribute("path", request.getRequestURI());
        return "error";
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String handleIllegalArgument(IllegalArgumentException ex, HttpServletRequest request, Model model) {
        logger.warn("Invalid request: {} at {}", ex.getMessage(), request.getRequestURI());
        model.addAttribute("errorTitle", "無效的請求");
        model.addAttribute("errorMessage", ex.getMessage());
        model.addAttribute("path", request.getRequestURI());
        return "error";
    }

    @ExceptionHandler(RuntimeException.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleRuntimeException(RuntimeException ex, HttpServletRequest request, Model model) {
        logger.error("Server error at {}", request.getRequestURI(), ex);
        model.addAttribute("errorTitle", "伺服器錯誤");
        model.addAttribute("errorMessage", "抱歉，系統發生問題，請稍後再試。" );
        model.addAttribute("path", request.getRequestURI());
        return "error";
    }
}
