package com.interviewiq.backend.repository;

import com.interviewiq.backend.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ResumeRepository extends JpaRepository<Resume, Long> {
    Optional<Resume> findTopByOrderByUploadedAtDesc();
    List<Resume> findByUserIdOrderByUploadedAtDesc(Long userId);
}