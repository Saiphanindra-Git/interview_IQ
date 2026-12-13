import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FaRobot,
  FaMicrophone,
  FaMicrophoneSlash,
  FaVideo,
  FaVideoSlash,
  FaPhoneSlash,
  FaSpinner,
  FaCheckCircle,
  FaExclamationTriangle,
  FaPaperPlane,
  FaUser,
  FaWaveSquare,
  FaCode,
  FaCommentDots,
  FaArrowRight,
} from "react-icons/fa";
import { answerAPI, questionAPI } from "../services/api";

// Interview Interaction States for AI Video Interview
const INTERVIEW_STATES = {
  INITIALIZING: "INITIALIZING",
  AI_SPEAKING: "AI_SPEAKING",
  LISTENING: "LISTENING",
  THINKING: "THINKING",
  COMPLETED: "COMPLETED",
};

const CODE_TEMPLATES = {
  java: `class Solution {\n    public int solve(int[] nums, int k) {\n        // Write your optimal solution here\n        \n    }\n}`,
  python: `class Solution:\n    def solve(self, nums: list[int], k: int) -> int:\n        # Write your optimal solution here\n        pass\n`,
  javascript: `function solve(nums, k) {\n    // Write your optimal solution here\n    \n}\n`,
  cpp: `class Solution {\npublic:\n    int solve(vector<int>& nums, int k) {\n        // Write your optimal solution here\n        \n    }\n};`,
  sql: `-- Write your SQL query below\nSELECT \nFROM \nWHERE \n`,
};

function Interview() {
  const location = useLocation();
  const navigate = useNavigate();
  const interviewData = location.state;

  const isCodingRound =
    interviewData?.interviewType?.toLowerCase().includes("coding") ||
    interviewData?.interviewType?.toLowerCase().includes("leet");

  // Questions & Navigation State
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Coding Round Specific State
  const [codeAnswer, setCodeAnswer] = useState("");
  const [approach, setApproach] = useState("");
  const [codingLanguage, setCodingLanguage] = useState("java");
  const [codingMessage, setCodingMessage] = useState("");
  const [codingSubmitting, setCodingSubmitting] = useState(false);
  const [isApproachListening, setIsApproachListening] = useState(false);

  // AI Video Interview Specific State
  const [interviewState, setInterviewState] = useState(INTERVIEW_STATES.INITIALIZING);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [cameraAllowed, setCameraAllowed] = useState(true);
  const [micAllowed, setMicAllowed] = useState(true);
  const [showEndModal, setShowEndModal] = useState(false);
  const [candidateAnswer, setCandidateAnswer] = useState("");
  const [interimText, setInterimText] = useState("");
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  // Refs for stable state tracking
  const videoRef = useRef(null);
  const localStreamRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const isListeningRef = useRef(false);
  const isMicEnabledRef = useRef(true);
  const interviewStateRef = useRef(INTERVIEW_STATES.INITIALIZING);
  const candidateAnswerRef = useRef("");
  const timerIntervalRef = useRef(null);

  const questionsRef = useRef([]);
  const currentIndexRef = useRef(0);
  const currentSpokenIndexRef = useRef(-1);
  const handleSubmitAnswerRef = useRef(null);

  // Approach Speech Recognition Ref
  const approachRecognitionRef = useRef(null);
  const approachTranscriptRef = useRef("");

  useEffect(() => {
    isMicEnabledRef.current = isMicEnabled;
  }, [isMicEnabled]);

  useEffect(() => {
    interviewStateRef.current = interviewState;
  }, [interviewState]);

  useEffect(() => {
    candidateAnswerRef.current = candidateAnswer;
  }, [candidateAnswer]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const {
    interviewId,
    role = "Software Engineer",
    company = "Company",
    interviewType = "Technical",
    difficulty = "MEDIUM",
  } = interviewData || {};

  // 1. Timer for AI Video Interview
  useEffect(() => {
    if (isCodingRound) return;
    timerIntervalRef.current = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isCodingRound]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // 2. Camera & Mic Media Setup (Only for AI Video Interview)
  useEffect(() => {
    if (isCodingRound) return;

    let streamInstance = null;

    async function setupMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user",
          },
          audio: true,
        });

        streamInstance = stream;
        localStreamRef.current = stream;
        setCameraAllowed(true);
        setMicAllowed(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn("Media devices access warning:", err);
        try {
          const audioOnlyStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamInstance = audioOnlyStream;
          localStreamRef.current = audioOnlyStream;
          setCameraAllowed(false);
          setMicAllowed(true);
        } catch (audioErr) {
          console.warn("Audio only access failed:", audioErr);
          setCameraAllowed(false);
          setMicAllowed(false);
        }
      }
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      setupMedia();
    } else {
      setCameraAllowed(false);
      setMicAllowed(false);
    }

    return () => {
      if (streamInstance) {
        streamInstance.getTracks().forEach((track) => track.stop());
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCodingRound]);

  useEffect(() => {
    if (!isCodingRound && videoRef.current && localStreamRef.current) {
      videoRef.current.srcObject = localStreamRef.current;
    }
  }, [isCodingRound, cameraAllowed, isVideoEnabled]);

  // 3. Speech Recognition for Video Interview
  const stopSpeechRecognition = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    isListeningRef.current = false;
  }, []);

  const startSpeechRecognition = useCallback(() => {
    if (!isMicEnabledRef.current) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("SpeechRecognition not supported in this browser.");
      return;
    }

    stopSpeechRecognition();

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        isListeningRef.current = true;
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalTrans = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTrans += transcript + " ";
          } else {
            interim += transcript;
          }
        }

        if (finalTrans) {
          setCandidateAnswer((prev) => {
            const updated = (prev + " " + finalTrans).trim();
            candidateAnswerRef.current = updated;
            return updated;
          });
        }
        setInterimText(interim);

        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        const totalWords = (candidateAnswerRef.current + " " + interim).trim().split(/\s+/).length;
        if (totalWords >= 4) {
          silenceTimerRef.current = setTimeout(() => {
            if (interviewStateRef.current === INTERVIEW_STATES.LISTENING) {
              if (handleSubmitAnswerRef.current) {
                handleSubmitAnswerRef.current();
              }
            }
          }, 3500);
        }
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition event error:", event.error);
        if (event.error === "not-allowed") {
          setMicAllowed(false);
        }
      };

      recognition.onend = () => {
        isListeningRef.current = false;
        if (
          interviewStateRef.current === INTERVIEW_STATES.LISTENING &&
          isMicEnabledRef.current
        ) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn("Failed to initialize speech recognition:", err);
    }
  }, [stopSpeechRecognition]);

  // 4. Speak Question Text (TTS)
  const speakQuestionText = useCallback(
    (text) => {
      if (!text || isCodingRound) return;

      stopSpeechRecognition();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      setInterviewState(INTERVIEW_STATES.AI_SPEAKING);

      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        utterance.lang = "en-US";

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Natural") ||
              v.name.includes("Google") ||
              v.name.includes("Samantha") ||
              v.name.includes("Zira") ||
              v.name.includes("David"))
        );
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        utterance.onend = () => {
          setInterviewState(INTERVIEW_STATES.LISTENING);
          startSpeechRecognition();
        };

        utterance.onerror = (e) => {
          console.warn("Speech synthesis error:", e);
          setInterviewState(INTERVIEW_STATES.LISTENING);
          startSpeechRecognition();
        };

        window.speechSynthesis.speak(utterance);
      } else {
        setTimeout(() => {
          setInterviewState(INTERVIEW_STATES.LISTENING);
          startSpeechRecognition();
        }, 1500);
      }
    },
    [isCodingRound, startSpeechRecognition, stopSpeechRecognition]
  );

  // 5. Submit Candidate's Answer to Gemini Backend
  const handleSubmitAnswer = useCallback(
    async (manualText) => {
      stopSpeechRecognition();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      setInterviewState(INTERVIEW_STATES.THINKING);

      const textToSubmit = (manualText !== undefined ? manualText : candidateAnswerRef.current).trim();
      const finalAnswer = textToSubmit || "No answer provided.";

      const activeIdx = currentIndexRef.current;
      const currentQ = questionsRef.current[activeIdx];
      if (!currentQ || !interviewId) {
        return;
      }

      try {
        await answerAPI.submitAnswer({
          interviewId,
          questionId: currentQ.id,
          userAnswer: finalAnswer,
        });

        // Clear error message on success
        setErrorMessage("");

        // Reset response buffers
        setCandidateAnswer("");
        setInterimText("");
        candidateAnswerRef.current = "";

        const nextIndex = activeIdx + 1;
        if (nextIndex < questionsRef.current.length) {
          // Advancing currentIndex will trigger the single question sync effect to speak the new question
          setCurrentIndex(nextIndex);
        } else {
          setInterviewState(INTERVIEW_STATES.COMPLETED);
          if (window.speechSynthesis) {
            const completionUtterance = new SpeechSynthesisUtterance(
              "Thank you for completing the interview. Compiling your performance evaluation report now."
            );
            window.speechSynthesis.speak(completionUtterance);
          }

          setTimeout(() => {
            navigate("/feedback", {
              state: {
                interviewId,
                role,
                company,
                interviewType,
              },
            });
          }, 3000);
        }
      } catch (err) {
        console.error("Error submitting answer to Gemini backend:", err);
        setErrorMessage("Failed to submit response to backend. Continuing interview...");
        const nextIndex = activeIdx + 1;
        if (nextIndex < questionsRef.current.length) {
          setCurrentIndex(nextIndex);
        } else {
          navigate("/feedback", {
            state: { interviewId, role, company, interviewType },
          });
        }
      }
    },
    [interviewId, role, company, interviewType, navigate, stopSpeechRecognition]
  );

  useEffect(() => {
    handleSubmitAnswerRef.current = handleSubmitAnswer;
  }, [handleSubmitAnswer]);

  // 6. Load Questions
  useEffect(() => {
    if (!interviewId) {
      setLoadingQuestions(false);
      return;
    }

    setLoadingQuestions(true);
    setErrorMessage("");

    if (interviewData?.questions && interviewData.questions.length > 0) {
      setQuestions(interviewData.questions);
      setLoadingQuestions(false);
    } else {
      questionAPI
        .getQuestionsByInterview(interviewId)
        .then((res) => {
          if (res && res.length > 0) {
            setQuestions(res);
          } else {
            setErrorMessage("No interview questions found for this session.");
          }
        })
        .catch((err) => {
          console.error("Failed to load interview questions:", err);
          setErrorMessage("Failed to load questions from backend. Please restart the interview.");
        })
        .finally(() => {
          setLoadingQuestions(false);
        });
    }
  }, [interviewId, interviewData?.questions]);

  // 7. Single Source of Truth for Question Voice Sync: speaks the exact question displayed on screen
  useEffect(() => {
    if (isCodingRound || loadingQuestions || questions.length === 0) return;

    const q = questions[currentIndex];
    if (!q || currentSpokenIndexRef.current === currentIndex) return;

    currentSpokenIndexRef.current = currentIndex;

    const timer = setTimeout(() => {
      speakQuestionText(q.questionText);
    }, 450);

    return () => clearTimeout(timer);
  }, [isCodingRound, questions, currentIndex, loadingQuestions, speakQuestionText]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      stopSpeechRecognition();
      if (approachRecognitionRef.current) {
        try {
          approachRecognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [stopSpeechRecognition]);

  // Coding Round: Speech recognition for Approach
  const toggleApproachMic = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setCodingMessage("Speech recognition is not supported in this browser.");
      return;
    }

    if (isApproachListening) {
      if (approachRecognitionRef.current) {
        try {
          approachRecognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsApproachListening(false);
    } else {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        approachTranscriptRef.current = approach;

        recognition.onstart = () => {
          setIsApproachListening(true);
          setCodingMessage("");
        };

        recognition.onresult = (event) => {
          let interim = "";
          let finalT = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalT += transcript + " ";
            } else {
              interim += transcript;
            }
          }
          const base = approachTranscriptRef.current ? approachTranscriptRef.current.trim() : "";
          const combined = (base + " " + finalT + interim).trim();
          setApproach(combined);
        };

        recognition.onerror = (event) => {
          console.warn("Approach mic error:", event.error);
          setIsApproachListening(false);
        };

        recognition.onend = () => {
          setIsApproachListening(false);
        };

        approachRecognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.warn("Failed to start approach mic:", err);
      }
    }
  };

  // Coding Round: Code Template insert
  const handleInsertTemplate = () => {
    const template = CODE_TEMPLATES[codingLanguage] || CODE_TEMPLATES.java;
    setCodeAnswer(template);
    setCodingMessage("Starter code template loaded.");
  };

  // Coding Round: Tab key handler
  const handleCodeKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const { selectionStart, selectionEnd, value } = e.target;
      const newText =
        value.substring(0, selectionStart) + "    " + value.substring(selectionEnd);
      setCodeAnswer(newText);
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = selectionStart + 4;
      }, 0);
    }
  };

  // Coding Round: Submit
  const handleCodingSubmit = async (e) => {
    e.preventDefault();

    if (!codeAnswer.trim()) {
      setCodingMessage("Please write your code solution before submitting.");
      return;
    }

    if (isApproachListening && approachRecognitionRef.current) {
      try {
        approachRecognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsApproachListening(false);
    }

    setCodingSubmitting(true);
    setCodingMessage("");

    const currentQ = questions[currentIndex] || { id: null };

    try {
      await answerAPI.submitAnswer({
        interviewId,
        questionId: currentQ.id,
        userAnswer: codeAnswer.trim(),
        approach: approach.trim() ? approach.trim() : null,
      });

      setCodeAnswer("");
      setApproach("");
      setCodingMessage("");

      if (currentIndex + 1 < questions.length) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        navigate("/feedback", {
          state: {
            interviewId,
            role,
            company,
            interviewType,
          },
        });
      }
    } catch (err) {
      console.error("Error submitting code answer:", err);
      setCodingMessage(
        err.response?.data?.message ||
          "Failed to submit answer. Please try submitting again."
      );
    } finally {
      setCodingSubmitting(false);
    }
  };

  // Controls for AI Video Interview
  const toggleMicrophone = () => {
    const nextState = !isMicEnabled;
    setIsMicEnabled(nextState);

    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }

    if (!nextState) {
      stopSpeechRecognition();
    } else if (interviewState === INTERVIEW_STATES.LISTENING) {
      startSpeechRecognition();
    }
  };

  const requestCameraAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: true,
      });

      localStreamRef.current = stream;
      setCameraAllowed(true);
      setIsVideoEnabled(true);
      setMicAllowed(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Manual camera access request failed:", err);
      setCameraAllowed(false);
    }
  };

  const toggleCamera = () => {
    if (!cameraAllowed) {
      requestCameraAccess();
      return;
    }

    const nextState = !isVideoEnabled;
    setIsVideoEnabled(nextState);

    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }
  };

  const handleEndInterviewSession = () => {
    stopSpeechRecognition();
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    navigate("/feedback", {
      state: {
        interviewId,
        role,
        company,
        interviewType,
      },
    });
  };

  // If no interview setup data
  if (!interviewId) {
    return (
      <div className="min-h-screen bg-[#070a12] text-slate-100 flex items-center justify-center px-6">
        <div className="rounded-3xl bg-slate-900/90 backdrop-blur-xl p-8 text-center shadow-2xl border border-slate-800 max-w-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <FaRobot className="text-2xl" />
          </div>
          <h1 className="text-2xl font-bold text-white">Interview Room Inactive</h1>
          <p className="mt-3 text-slate-400 text-sm">
            Please configure your interview parameters from the setup screen to enter the live room.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={() => navigate("/interview-setup")}
              className="w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30"
            >
              Start New Interview
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="w-full rounded-xl bg-slate-800 px-6 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 transition border border-slate-700"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex] || {
    questionText: "Loading interview question...",
    category: isCodingRound ? "CODING" : "Technical",
    difficulty: difficulty || "MEDIUM",
  };

  const progressPercent =
    questions.length > 0
      ? Math.round(((currentIndex + 1) / questions.length) * 100)
      : 0;

  // =========================================================================
  // 1. LEETCODE / LIVE CODING ROUND UI (PRESERVED STATE)
  // =========================================================================
  if (isCodingRound) {
    return (
      <div className="min-h-screen bg-[#070b19] text-slate-100 px-4 md:px-8 py-8 transition-colors duration-200 font-sans">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2.5">
                <span className="text-amber-400">⚡</span> Live Coding Interview
              </h1>
              <p className="mt-1 text-xs md:text-sm text-slate-400">
                Personalized CODING session for{" "}
                <span className="font-semibold text-slate-200">{role}</span> at{" "}
                <span className="font-semibold text-slate-200">{company}</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <span className="rounded-full bg-indigo-950/80 border border-indigo-700/60 px-3.5 py-1 text-xs font-bold text-indigo-300 uppercase tracking-wider">
                CODING
              </span>
              <span className="rounded-full bg-slate-800/90 border border-slate-700 px-3 py-1 text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                💻 Code Workspace
              </span>
            </div>
          </div>

          {/* Progress Bar Card */}
          <div className="mb-6 rounded-2xl bg-[#0d1428] p-5 shadow-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs md:text-sm">
              <span className="font-bold text-slate-300">
                Question {questions.length > 0 ? currentIndex + 1 : 0} of {questions.length || 5}
              </span>
              <span className="text-xs md:text-sm font-bold text-indigo-400">
                {progressPercent}% Complete
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-500 shadow-sm shadow-indigo-500/50"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Main Coding Container */}
          {loadingQuestions ? (
            <div className="rounded-3xl bg-[#0d1428] p-12 text-center shadow-xl border border-slate-800/80">
              <FaSpinner className="mx-auto text-3xl text-indigo-400 animate-spin mb-3" />
              <p className="text-slate-400 font-medium text-sm">Loading coding problem...</p>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#0d1428] p-6 md:p-8 shadow-2xl border border-slate-800/90">
              {/* Question Header Badges */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider bg-indigo-950/70 border border-indigo-800/60 px-3 py-1 rounded-full">
                  QUESTION {currentIndex + 1} OF {questions.length} (CODING)
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-3 py-1 rounded-full">
                  Difficulty: {currentQuestion.difficulty || difficulty || "MEDIUM"}
                </span>
              </div>

              {/* Problem Description */}
              <div className="text-sm md:text-base leading-relaxed text-slate-100 whitespace-pre-line font-medium mb-6">
                {currentQuestion.questionText}
              </div>

              <form onSubmit={handleCodingSubmit}>
                <div className="space-y-5">
                  {/* Code Editor */}
                  <div className="rounded-2xl border border-slate-700/80 overflow-hidden shadow-xl bg-slate-950">
                    <div className="flex items-center justify-between bg-slate-900/90 px-4 py-3 border-b border-slate-800 text-white">
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-xs">
                          <FaCode /> Code Solution
                        </div>
                        <select
                          value={codingLanguage}
                          onChange={(e) => {
                            setCodingLanguage(e.target.value);
                            const t = CODE_TEMPLATES[e.target.value] || "";
                            setCodeAnswer(t);
                          }}
                          className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-emerald-400 font-mono outline-none cursor-pointer focus:border-indigo-500"
                        >
                          <option value="java">Java</option>
                          <option value="python">Python</option>
                          <option value="javascript">JavaScript</option>
                          <option value="cpp">C++</option>
                          <option value="sql">SQL</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleInsertTemplate}
                          className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg text-slate-200 transition border border-slate-700"
                        >
                          Insert Starter Code
                        </button>
                      </div>

                      <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
                        Tab = Indent
                      </span>
                    </div>

                    <textarea
                      value={codeAnswer}
                      onChange={(e) => {
                        setCodeAnswer(e.target.value);
                        setCodingMessage("");
                      }}
                      onKeyDown={handleCodeKeyDown}
                      rows={12}
                      placeholder="// Type your complete algorithmic code solution here..."
                      className="w-full font-mono text-sm leading-relaxed p-4 bg-slate-950 text-emerald-400 border-none outline-none focus:ring-0 shadow-inner resize-y"
                      spellCheck="false"
                    />
                  </div>

                  {/* Explain Your Approach Section */}
                  <div className="rounded-2xl bg-slate-900/70 p-4 border border-slate-800/90">
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="text-xs font-bold text-indigo-300 flex items-center gap-2">
                        <FaCommentDots className="text-indigo-400" />
                        Explain Your Approach (Optional / Spoken or Typed)
                      </label>

                      <button
                        type="button"
                        onClick={toggleApproachMic}
                        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm ${
                          isApproachListening
                            ? "bg-red-600 text-white animate-pulse"
                            : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-600/30"
                        }`}
                      >
                        <FaMicrophone />
                        {isApproachListening ? "Stop Recording Approach" : "🎤 Explain Approach"}
                      </button>
                    </div>

                    <textarea
                      value={approach}
                      onChange={(e) => setApproach(e.target.value)}
                      rows={3}
                      placeholder="Use the 🎤 'Explain Approach' mic or type your logic, time complexity (e.g. O(n)), space complexity, and edge case handling here..."
                      className="w-full rounded-xl border border-slate-700/80 bg-slate-950 p-3 text-xs leading-relaxed text-slate-200 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Message / Status Alert */}
                {codingMessage && (
                  <div className="mt-4 rounded-xl bg-indigo-950/60 p-3 text-center text-xs font-semibold text-indigo-300 border border-indigo-800/50">
                    {codingMessage}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={codingSubmitting || !codeAnswer.trim()}
                  className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
                >
                  {codingSubmitting ? (
                    <>
                      <FaSpinner className="animate-spin text-base" />
                      {currentIndex + 1 < questions.length
                        ? "Evaluating code & loading next problem..."
                        : "Evaluating final code & compiling report..."}
                    </>
                  ) : (
                    <>
                      {currentIndex + 1 < questions.length
                        ? "Submit Code & Next Problem"
                        : "Submit Code & View Evaluation Report"}
                      <FaArrowRight />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. AI VIDEO INTERVIEW UI (BEHAVIORAL, HR, TECHNICAL, ETC.)
  // =========================================================================
  return (
    <div className="min-h-screen w-full bg-[#070a12] text-slate-100 flex flex-col overflow-hidden select-none font-sans">
      {/* 1. TOP BAR */}
      <header className="h-16 px-4 md:px-8 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md flex items-center justify-between z-20 flex-shrink-0">
        {/* Left: Video Icon + Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <FaVideo className="text-sm" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm md:text-base font-bold text-white tracking-tight">
                AI Interview — <span className="text-indigo-300 font-semibold">{role}</span>
              </h1>
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {interviewType}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Target: <span className="text-slate-300">{company}</span>
            </p>
          </div>
        </div>

        {/* Right: Timer, Recording Indicator, End Session */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Recording Badge */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
            <span className="tracking-wide text-[11px] font-bold uppercase">REC</span>
          </div>

          {/* Live Timer */}
          <div className="px-3.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-200 font-mono text-xs font-semibold tracking-wider">
            ⏱ {formatTimer(secondsElapsed)}
          </div>

          {/* End Session Button */}
          <button
            onClick={() => setShowEndModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-bold transition flex items-center gap-1.5"
          >
            <FaPhoneSlash className="text-xs" />
            <span className="hidden sm:inline">End Session</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN INTERVIEW PANELS (CANDIDATE LEFT, AI INTERVIEWER RIGHT) */}
      <main className="flex-1 p-3 md:p-6 flex flex-col justify-center max-w-7xl mx-auto w-full relative">
        {loadingQuestions ? (
          <div className="flex flex-col items-center justify-center p-12 bg-slate-900/60 rounded-3xl border border-slate-800/80">
            <FaSpinner className="text-4xl text-indigo-400 animate-spin mb-4" />
            <h3 className="text-lg font-bold text-white">Configuring AI Interview Room...</h3>
            <p className="text-xs text-slate-400 mt-1">
              Gemini is synthesizing targeted questions for {role} at {company}
            </p>
          </div>
        ) : errorMessage ? (
          <div className="p-8 bg-red-950/40 border border-red-800/60 rounded-3xl text-center max-w-lg mx-auto">
            <FaExclamationTriangle className="text-3xl text-red-400 mx-auto mb-3" />
            <p className="text-sm text-red-200">{errorMessage}</p>
            <button
              onClick={() => navigate("/interview-setup")}
              className="mt-4 px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition"
            >
              Back to Setup
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 flex-1 items-stretch min-h-[440px] md:min-h-[520px]">
            {/* ---------------------------------------------------- */}
            {/* LEFT PANEL: CANDIDATE VIDEO PANEL                     */}
            {/* ---------------------------------------------------- */}
            <div className="relative rounded-3xl bg-slate-950 border border-slate-800/90 shadow-2xl overflow-hidden flex flex-col justify-between group">
              {/* Top Video Overlay: Status Indicators */}
              <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-emerald-400 shadow-lg">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Candidate Camera
                </div>

                <div className="flex items-center gap-1.5">
                  {!isMicEnabled && (
                    <div className="px-2.5 py-1 rounded-full bg-red-500/80 backdrop-blur-md text-[11px] font-bold text-white flex items-center gap-1 shadow-lg">
                      <FaMicrophoneSlash /> Muted
                    </div>
                  )}
                  {!isVideoEnabled && (
                    <div className="px-2.5 py-1 rounded-full bg-amber-500/80 backdrop-blur-md text-[11px] font-bold text-white flex items-center gap-1 shadow-lg">
                      <FaVideoSlash /> Off
                    </div>
                  )}
                </div>
              </div>

              {/* Video Feed / Fallback Placeholder */}
              <div className="relative w-full h-full flex-1 flex items-center justify-center bg-gradient-to-b from-slate-900 to-[#0b0f19] min-h-[280px]">
                {cameraAllowed && isVideoEnabled ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform -scale-x-100"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center z-10">
                    <div className="h-20 w-20 rounded-full bg-slate-800/80 border-2 border-slate-700 flex items-center justify-center text-slate-400 mb-3 shadow-inner">
                      <FaUser className="text-3xl text-slate-500" />
                    </div>
                    <p className="text-sm font-semibold text-slate-300">
                      {!cameraAllowed ? "Webcam Permission Required" : "Webcam Turned Off"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mb-3">
                      Please enable your camera to have a full face-to-face AI interview experience.
                    </p>
                    <button
                      type="button"
                      onClick={requestCameraAccess}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/30"
                    >
                      <FaVideo className="text-xs" />
                      <span>Enable Webcam</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom Video Overlay: Nameplate ("You") */}
              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
                <div className="px-4 py-1.5 rounded-2xl bg-black/65 backdrop-blur-md border border-white/10 text-xs font-bold text-white shadow-xl flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-400"></span>
                  You (Candidate)
                </div>

                {interviewState === INTERVIEW_STATES.LISTENING && isMicEnabled && (
                  <div className="px-3 py-1 rounded-2xl bg-emerald-500/20 backdrop-blur-md border border-emerald-500/40 text-[11px] font-bold text-emerald-300 shadow-xl flex items-center gap-1.5 animate-pulse">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                    Mic Active
                  </div>
                )}
              </div>
            </div>

            {/* ---------------------------------------------------- */}
            {/* RIGHT PANEL: AI INTERVIEWER PANEL                    */}
            {/* ---------------------------------------------------- */}
            <div className="relative rounded-3xl bg-slate-950 border border-slate-800/90 shadow-2xl overflow-hidden flex flex-col justify-between p-6 md:p-8 bg-radial from-indigo-950/20 via-slate-950 to-slate-950">
              {/* Top Header: AI Identity */}
              <div className="flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 border border-indigo-400/30">
                    <FaRobot className="text-lg" />
                  </div>
                  <div>
                    <h2 className="text-sm md:text-base font-bold text-white tracking-tight">
                      AI Interviewer
                    </h2>
                    <p className="text-[11px] text-indigo-400 font-semibold tracking-wide">
                      Gemini Adaptive Assessor
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-2">
                  {interviewState === INTERVIEW_STATES.AI_SPEAKING && (
                    <div className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/10">
                      <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping"></span>
                      AI Speaking
                    </div>
                  )}

                  {interviewState === INTERVIEW_STATES.LISTENING && (
                    <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/10">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      Listening...
                    </div>
                  )}

                  {interviewState === INTERVIEW_STATES.THINKING && (
                    <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-500/10">
                      <FaSpinner className="animate-spin text-xs" />
                      Thinking...
                    </div>
                  )}

                  {interviewState === INTERVIEW_STATES.COMPLETED && (
                    <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-lg">
                      <FaCheckCircle className="text-xs" />
                      Interview Complete
                    </div>
                  )}
                </div>
              </div>

              {/* Center Visual: AI Avatar & Waveform Audio Visualizer */}
              <div className="my-auto py-6 flex flex-col items-center justify-center z-10">
                {/* AI Holographic Avatar Sphere */}
                <div className="relative mb-6 flex items-center justify-center">
                  <div
                    className={`absolute inset-0 rounded-full blur-2xl transition-all duration-700 ${
                      interviewState === INTERVIEW_STATES.AI_SPEAKING
                        ? "bg-indigo-500/40 scale-125 animate-ai-glow"
                        : interviewState === INTERVIEW_STATES.LISTENING
                        ? "bg-emerald-500/30 scale-110"
                        : "bg-purple-500/20 scale-100"
                    }`}
                  ></div>

                  {interviewState === INTERVIEW_STATES.LISTENING && (
                    <div className="absolute h-36 w-36 rounded-full border border-emerald-500/40 animate-listening-ripple"></div>
                  )}

                  <div
                    className={`relative h-28 w-28 md:h-32 md:w-32 rounded-full bg-gradient-to-tr from-slate-900 via-indigo-950 to-slate-900 border-2 flex items-center justify-center shadow-2xl transition-all duration-500 ${
                      interviewState === INTERVIEW_STATES.AI_SPEAKING
                        ? "border-indigo-400 shadow-indigo-500/40 scale-105"
                        : interviewState === INTERVIEW_STATES.LISTENING
                        ? "border-emerald-400 shadow-emerald-500/30"
                        : "border-slate-700 shadow-none"
                    }`}
                  >
                    <FaRobot
                      className={`text-4xl md:text-5xl transition-colors duration-300 ${
                        interviewState === INTERVIEW_STATES.AI_SPEAKING
                          ? "text-indigo-300 animate-pulse"
                          : interviewState === INTERVIEW_STATES.LISTENING
                          ? "text-emerald-300"
                          : "text-slate-400"
                      }`}
                    />
                  </div>
                </div>

                {/* Animated Audio Waveform Equalizer */}
                <div className="h-12 flex items-center justify-center gap-1.5 px-6">
                  {interviewState === INTERVIEW_STATES.AI_SPEAKING ? (
                    <>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-1"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-2"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-3"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-4"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-5"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-6"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-7"></div>
                      <div className="w-1.5 bg-gradient-to-t from-indigo-500 to-purple-400 rounded-full animate-eq-8"></div>
                    </>
                  ) : interviewState === INTERVIEW_STATES.LISTENING ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                      <span>Speak your answer clearly...</span>
                    </div>
                  ) : interviewState === INTERVIEW_STATES.THINKING ? (
                    <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                      <FaSpinner className="animate-spin text-sm" />
                      <span>Analyzing response and synthesizing evaluation...</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 opacity-20">
                      <div className="w-1.5 h-1.5 bg-slate-500 rounded-full"></div>
                      <div className="w-1.5 h-1.5 bg-slate-500 rounded-full"></div>
                      <div className="w-1.5 h-1.5 bg-slate-500 rounded-full"></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Subtitles & Question Display Area */}
              <div className="mt-2 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800/80 p-4 shadow-xl z-10">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FaWaveSquare /> AI Prompt ({currentIndex + 1}/{questions.length || 1})
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Category: {currentQuestion.category || interviewType}
                  </span>
                </div>

                <p className="text-sm md:text-base font-semibold leading-relaxed text-slate-100 line-clamp-4">
                  "{currentQuestion.questionText}"
                </p>

                {(candidateAnswer || interimText) && interviewState === INTERVIEW_STATES.LISTENING && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-start gap-2">
                    <span className="text-[11px] font-bold text-emerald-400 flex-shrink-0">You:</span>
                    <p className="text-xs text-slate-300 italic line-clamp-2">
                      {candidateAnswer} <span className="text-emerald-400">{interimText}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 3. BOTTOM FLOATING CONTROLS DOCK */}
      <footer className="py-4 px-6 flex items-center justify-center z-20 flex-shrink-0">
        <div className="flex items-center gap-3 md:gap-4 px-6 py-2.5 rounded-full bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 shadow-2xl">
          <button
            type="button"
            onClick={toggleMicrophone}
            title={isMicEnabled ? "Mute Microphone" : "Unmute Microphone"}
            className={`h-12 w-12 rounded-full flex items-center justify-center text-lg transition shadow-md ${
              isMicEnabled
                ? "bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600"
                : "bg-red-500/25 hover:bg-red-500/35 text-red-400 border border-red-500/50"
            }`}
          >
            {isMicEnabled ? <FaMicrophone /> : <FaMicrophoneSlash />}
          </button>

          <button
            type="button"
            onClick={toggleCamera}
            title={isVideoEnabled ? "Turn Off Camera" : "Turn On Camera"}
            className={`h-12 w-12 rounded-full flex items-center justify-center text-lg transition shadow-md ${
              isVideoEnabled && cameraAllowed
                ? "bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600"
                : "bg-red-500/25 hover:bg-red-500/35 text-red-400 border border-red-500/50"
            }`}
          >
            {isVideoEnabled && cameraAllowed ? <FaVideo /> : <FaVideoSlash />}
          </button>

          {interviewState === INTERVIEW_STATES.LISTENING && (
            <button
              type="button"
              onClick={() => handleSubmitAnswer()}
              title="Done speaking, submit your response"
              className="px-4 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/30"
            >
              <FaPaperPlane className="text-xs" />
              <span>Done Speaking</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowEndModal(true)}
            title="End Interview Session"
            className="h-12 w-12 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center text-lg transition shadow-lg shadow-red-600/30"
          >
            <FaPhoneSlash />
          </button>
        </div>
      </footer>

      {/* Confirmation Modal */}
      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="h-12 w-12 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto mb-3">
              <FaPhoneSlash className="text-xl" />
            </div>
            <h3 className="text-lg font-bold text-white">End Interview Session?</h3>
            <p className="text-xs text-slate-400 mt-2">
              Are you sure you want to end this interview? All recorded answers will be compiled into your AI performance feedback report.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition border border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEndInterviewSession}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition shadow-lg shadow-red-600/30"
              >
                End & View Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Interview;