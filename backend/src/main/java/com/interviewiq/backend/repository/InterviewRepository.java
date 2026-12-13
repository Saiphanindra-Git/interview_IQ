package com.interviewiq.backend.repository;

import com.interviewiq.backend.entity.Interview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InterviewRepository extends JpaRepository<Interview, Long> {
    List<Interview> findTop5ByUserIdOrderByStartedAtDesc(Long userId);
    List<Interview> findByUserIdOrderByStartedAtDesc(Long userId);
    List<Interview> findTop5ByOrderByStartedAtDesc();
}