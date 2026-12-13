package com.interviewiq.backend.repository;

import com.interviewiq.backend.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByInterviewIdOrderByQuestionOrderAsc(Long interviewId);
    List<Question> findByInterviewId(Long interviewId);
}