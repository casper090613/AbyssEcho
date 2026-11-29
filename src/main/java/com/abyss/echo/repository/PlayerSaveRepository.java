package com.abyss.echo.repository;

import com.abyss.echo.entity.PlayerSave;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlayerSaveRepository extends JpaRepository<PlayerSave, Long> {
    Optional<PlayerSave> findByNameAndUserId(String name, Long userId);
    Optional<PlayerSave> findByIdAndUserId(Long id, Long userId);
    List<PlayerSave> findAllByUserId(Long userId);
    Optional<PlayerSave> findByUserId(Long userId);
}
