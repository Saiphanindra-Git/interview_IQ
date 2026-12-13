package com.interviewiq.backend.repository;

import com.interviewiq.backend.entity.Answer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnswerRepository extends JpaRepository<Answer, Long> {

    List<Answer> findByInterviewId(Long interviewId);

    List<Answer> findByQuestionId(Long questionId);

    Optional<Answer> findByInterviewIdAndQuestionId(Long interviewId, Long questionId);
}
