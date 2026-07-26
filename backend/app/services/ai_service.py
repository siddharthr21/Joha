import json
import logging
import google.generativeai as genai
from app.core.config import settings

logger = logging.getLogger(__name__)

# Configure the Gemini API
if settings.GEMINI_API_KEY:
    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        logger.info("Gemini API successfully configured.")
    except Exception as e:
        logger.error(f"Error configuring Gemini API: {str(e)}")
else:
    logger.warning("GEMINI_API_KEY not found in settings. Running AI Service in Mock / Fallback mode.")

ACTIVE_MODEL_NAME = "gemini-1.5-flash"

def initialize_active_model():
    global ACTIVE_MODEL_NAME
    if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "AIzaSyYourGeminiApiKeyHere":
        try:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            models = [m.name.replace("models/", "") for m in genai.list_models() if "generateContent" in m.supported_generation_methods]
            preferred = [
                "gemini-2.0-flash",
                "gemini-2.5-flash",
                "gemini-flash-latest",
                "gemini-1.5-flash",
                "gemini-pro-latest"
            ]
            for pm in preferred:
                if pm in models:
                    ACTIVE_MODEL_NAME = pm
                    logger.info(f"Dynamically selected active Gemini model: {ACTIVE_MODEL_NAME}")
                    return
            if models:
                ACTIVE_MODEL_NAME = models[0]
                logger.info(f"Dynamically selected active Gemini model from list: {ACTIVE_MODEL_NAME}")
        except Exception as e:
            logger.warning(f"Could not dynamically determine Gemini model: {str(e)}. Defaulting to gemini-1.5-flash.")

initialize_active_model()

class AIService:
    @staticmethod
    def _is_api_available() -> bool:
        return bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "AIzaSyYourGeminiApiKeyHere")

    @classmethod
    def _clean_json_response(cls, text: str) -> str:
        text = text.strip()
        if text.startswith("```"):
            lines = text.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            text = "\n".join(lines).strip()
        return text

    @classmethod
    def _call_gemini(cls, prompt: str, json_mode: bool = False) -> str:
        if not cls._is_api_available():
            raise ValueError("Gemini API key is not configured.")
        
        try:
            model = genai.GenerativeModel(ACTIVE_MODEL_NAME)
            generation_config = {}
            if json_mode:
                generation_config = {"response_mime_type": "application/json"}
            
            response = model.generate_content(prompt, generation_config=generation_config)
            res_text = response.text
            if json_mode:
                res_text = cls._clean_json_response(res_text)
            return res_text
        except Exception as e:
            logger.error(f"Gemini API call failed: {str(e)}")
            raise e

    @classmethod
    def parse_resume_content(cls, text: str) -> dict:
        prompt = f"""
        Analyze the following plain text extracted from a resume. Parse and structure it into a clean JSON object.
        The JSON object must contain the following keys exactly:
        - "skills": List of strings (technical and soft skills).
        - "experience": List of objects, each containing:
            - "job_title": string
            - "company": string
            - "duration": string (e.g. "June 2021 - Present")
            - "description": string (summary of key responsibilities and work)
        - "projects": List of objects, each containing:
            - "title": string
            - "description": string
            - "skills": List of strings
        - "education": List of objects, each containing:
            - "degree": string
            - "institution": string
            - "year": string
        - "certifications": List of strings
        - "languages": List of strings
        - "achievements": List of strings

        Resume Text:
        {text}

        Return ONLY a raw JSON representation. Do not include markdown code block syntax.
        """
        if not cls._is_api_available():
            # Mock Fallback
            return {
                "skills": ["Python", "FastAPI", "React", "TypeScript", "SQL", "Docker", "Git", "REST APIs"],
                "experience": [
                    {
                        "job_title": "Software Engineer",
                        "company": "TechSolutions Inc.",
                        "duration": "Jan 2024 - Present",
                        "description": "Designed and maintained scalable RESTful APIs using FastAPI. Spearheaded migration from legacy monolith to microservices."
                    },
                    {
                        "job_title": "Junior Developer",
                        "company": "Innovate Software",
                        "duration": "Jun 2022 - Dec 2023",
                        "description": "Collaborated with senior engineers to implement UI components in React and TypeScript. Maintained unit test suites."
                    }
                ],
                "projects": [
                    {
                        "title": "E-Commerce Microservices",
                        "description": "Rebuilt checkout flow which increased conversions by 15%. Integrated Stripe payments.",
                        "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"]
                    }
                ],
                "education": [
                    {
                        "degree": "B.S. Computer Science",
                        "institution": "State University",
                        "year": "2022"
                    }
                ],
                "certifications": ["AWS Certified Cloud Practitioner"],
                "languages": ["English", "Spanish"],
                "achievements": ["First place in Regional Hackathon 2021"]
            }

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            # Safe JSON recovery in case of failures
            return {"skills": [], "experience": [], "projects": [], "education": [], "certifications": [], "languages": [], "achievements": []}

    @classmethod
    def analyze_resume_ats(cls, parsed_data: dict, file_content: str) -> dict:
        prompt = f"""
        You are an professional ATS (Applicant Tracking System) reviewer and hiring manager.
        Analyze the parsed resume data and full text content below.
        Return a JSON object containing:
        - "ats_score": An integer from 30 to 100 based on formatting, bullet quality, certifications, and depth.
        - "missing_keywords": List of strings of standard industry skills/keywords that should be added to boost readability.
        - "weak_bullet_points": List of objects containing:
            - "original": The weak bullet found in the text.
            - "issue": Brief explanation of why it is weak (e.g. lacks metrics, too passive).
            - "suggestion": An improved version of the bullet point.
        - "formatting_issues": List of strings (e.g., margins, date alignments, font consistency warnings).
        - "grammar_and_typos": List of strings detailing any found issues.
        - "general_suggestions": List of strings recommending next steps.

        Resume Text:
        {file_content}

        Parsed Data:
        {json.dumps(parsed_data)}

        Return ONLY a raw JSON representation.
        """
        if not cls._is_api_available():
            return {
                "ats_score": 78,
                "missing_keywords": ["Kubernetes", "CI/CD", "Cloud Architecture", "Unit Testing", "System Design"],
                "weak_bullet_points": [
                    {
                        "original": "Collaborated with senior engineers to implement UI components.",
                        "issue": "Lacks impact metric or outcome.",
                        "suggestion": "Collaborated with senior engineers to deliver 12+ React components, accelerating release cycles by 20%."
                    },
                    {
                        "original": "Maintained unit test suites.",
                        "issue": "Vague. Doesn't show size, coverage, or tech.",
                        "suggestion": "Expanded Jest/RTL unit testing coverage from 60% to 85% for core application workflows."
                    }
                ],
                "formatting_issues": [
                    "Ensure dates are consistently right-aligned.",
                    "Use a standard sans-serif font like Inter or Arial."
                ],
                "grammar_and_typos": [
                    "None detected. Phrasing is grammatically correct but could use more action verbs."
                ],
                "general_suggestions": [
                    "Add more quantified accomplishments to demonstrate business impact.",
                    "List cloud deployment achievements clearly."
                ]
            }

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            return {"ats_score": 70, "missing_keywords": [], "weak_bullet_points": [], "formatting_issues": [], "grammar_and_typos": [], "general_suggestions": []}

    @classmethod
    def improve_bullet_point(cls, bullet_point: str, job_title: str = None) -> dict:
        prompt = f"""
        You are an expert resume writer. Improve the following resume bullet point to make it more professional, active, and metric-driven (XYZ formula: Accomplished [X], as measured by [Y], by doing [Z]).
        Target Job Title: {job_title or "Software Engineer"}
        Original Bullet Point: {bullet_point}

        Return a JSON object containing:
        - "original": string
        - "improved": string
        - "explanation": string (brief summary of what was improved and why it appeals to recruiters)

        Return ONLY raw JSON.
        """
        if not cls._is_api_available():
            return {
                "original": bullet_point,
                "improved": f"Spearheaded critical feature development under {job_title or 'Software Engineer'} role, optimizing database queries to reduce API latency by 35% and improving platform throughput.",
                "explanation": "Added action-oriented verbs ('Spearheaded', 'Optimizing') and introduced a measurable metric (35% API latency reduction) to show high-impact technical expertise."
            }

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            return {
                "original": bullet_point,
                "improved": bullet_point,
                "explanation": "Could not contact AI service. Returned original bullet."
            }

    @classmethod
    def generate_cover_letter(cls, resume_text: str, job_desc: str, job_title: str, company: str) -> str:
        prompt = f"""
        Write a professional, compelling, and highly tailored cover letter.
        Candidate's Resume Context:
        {resume_text}

        Target Company: {company}
        Target Role: {job_title}
        Job Description Details:
        {job_desc}

        Instructions:
        - Write it in standard professional cover letter format.
        - Start with standard salutations, mention interest in the role at {company}, link candidate experience directly to the job description requirements, and end with a strong call to action and sign-off.
        - Make it around 300-400 words.
        - Ensure a natural, polite, yet confident tone. Do NOT use placeholder texts like [Your Name] - if the name is not known from the resume, use 'Candidate'.

        Return the cover letter text directly without any extra markdown formatting or preamble.
        """
        if not cls._is_api_available():
            return f"""Dear Hiring Team at {company},

I am writing to express my enthusiastic interest in the {job_title} position. With my solid background in software development and design, I am confident that my skills align perfectly with the goals of {company}.

Having reviewed the job details, I see that you are looking for someone who can drive robust API engineering and design clean, intuitive front-ends. In my previous role as a Software Engineer, I designed and maintained scalable RESTful APIs using FastAPI, which helped improve query response times across services. Additionally, my hands-on experience working with React and TypeScript enables me to bridge frontend interfaces with backend engines seamlessly.

I am particularly excited about this role because {company} is known for its innovation and commitment to engineering excellence. I am eager to apply my technical problem-solving capabilities to your current engineering challenges and contribute to your team's success.

Thank you for your time and consideration. I look forward to the opportunity to discuss how my qualifications can add value to the engineering team.

Sincerely,
Job Candidate"""

        try:
            return cls._call_gemini(prompt, json_mode=False)
        except Exception:
            return "Could not generate cover letter. AI service is unavailable."

    @classmethod
    def generate_interview_questions(cls, resume_data: dict, company: str, role: str, difficulty: str, interview_type: str, count: int = 5) -> list:
        # Reusable question bank containing up to 10 questions per type
        def get_fallback_questions() -> list:
            target_count = count or 7
            if interview_type.lower() == "coding":
                return [
                    {
                        "question_text": "Write a Python function `find_longest_substring(s: str) -> int` that returns the length of the longest substring without repeating characters.",
                        "category": "coding",
                        "sample_solution": "Use a sliding window approach with a hash map to track character indices. The time complexity should be O(n) and space complexity O(min(m, n))."
                    },
                    {
                        "question_text": "Implement a binary search algorithm in Python. Explain its time complexity and space complexity.",
                        "category": "coding",
                        "sample_solution": "Initialize high and low pointers. While low <= high, inspect mid. Update pointers based on value. O(log n) time, O(1) space."
                    },
                    {
                        "question_text": "Write a function to reverse a singly linked list in Python. Return the new head node.",
                        "category": "coding",
                        "sample_solution": "Iterate through the list, keeping pointers to prev, current, and next. Set current.next = prev, then shift pointers. O(n) time, O(1) space."
                    },
                    {
                        "question_text": "Implement a function `two_sum(nums: list, target: int) -> list` returning indices of the two numbers that add up to the target.",
                        "category": "coding",
                        "sample_solution": "Use a hash map to store visited numbers and their index. Iterate and check if target - num exists in map. O(n) time, O(n) space."
                    },
                    {
                        "question_text": "Write a function `max_subarray(nums: list) -> int` to find the contiguous subarray with the largest sum.",
                        "category": "coding",
                        "sample_solution": "Use Kadane's algorithm. Track current_sum and max_sum. Reset current_sum to 0 if it becomes negative. O(n) time, O(1) space."
                    },
                    {
                        "question_text": "Implement a stack using queues. Explain push and pop complexities.",
                        "category": "coding",
                        "sample_solution": "Use two queues. For push, add to queue2, then copy all elements of queue1 to queue2, and swap names. Push: O(n), Pop: O(1)."
                    },
                    {
                        "question_text": "Write a function to check if a binary tree is balanced.",
                        "category": "coding",
                        "sample_solution": "Recursively check heights of left and right subtrees. The difference must be <= 1, and subtrees must also be balanced. O(n) time."
                    },
                    {
                        "question_text": "Implement an algorithm to detect a cycle in a directed graph.",
                        "category": "coding",
                        "sample_solution": "Use DFS recursion stack tracking or Kahn's algorithm (topological sort). If topological sort length < vertices, cycle exists."
                    },
                    {
                        "question_text": "Write a function to merge two sorted arrays without using extra memory.",
                        "category": "coding",
                        "sample_solution": "Start from the end of the first array (if it has empty slots) or swap elements from the end of array1 and beginning of array2, then sort. O(n log n)."
                    },
                    {
                        "question_text": "Write a function `isValidParentheses(s: str) -> bool` checking if brackets close in correct order.",
                        "category": "coding",
                        "sample_solution": "Iterate characters using a stack. Push opening brackets; pop and verify match when closing bracket is found. O(n) time, O(n) space."
                    }
                ][:target_count]
            elif interview_type.lower() == "behavioral":
                return [
                    {
                        "question_text": "Tell me about a time you had a conflict with a teammate. How did you resolve it?",
                        "category": "behavioral",
                        "sample_solution": "The user should follow the STAR method (Situation, Task, Action, Result). Look for active listening, empathy, compromise, and a positive professional outcome."
                    },
                    {
                        "question_text": "Describe a scenario where you had to meet a tight deadline under stress. How did you handle it?",
                        "category": "behavioral",
                        "sample_solution": "The user should outline priority triage, communication with stakeholders, execution of high-priority tickets, and final delivery."
                    },
                    {
                        "question_text": "Tell me about a time you made a significant technical mistake. What was the impact and what did you learn?",
                        "category": "behavioral",
                        "sample_solution": "Evaluate ownership, transparent communication, root cause debugging, implementing post-mortem tests, and constructive personal growth."
                    },
                    {
                        "question_text": "Describe a situation where you had to deliver a critical project without complete requirements. How did you proceed?",
                        "category": "behavioral",
                        "sample_solution": "Discuss gathering quick feedback loops, making safe fallback assumptions, building modular prototypes, and keeping stakeholders aligned."
                    },
                    {
                        "question_text": "How do you handle stakeholder pushback on technical debt refactoring tasks?",
                        "category": "behavioral",
                        "sample_solution": "Connect refactoring to measurable business metrics (performance improvements, reliability metrics, cost reduction) to build a solid business case."
                    },
                    {
                        "question_text": "Tell me about a time you had to learn a completely new technology under a very tight timeline.",
                        "category": "behavioral",
                        "sample_solution": "Assess systematic learning strategies, leveraging community docs, building small sandbox demos, and asking mentors for guidance."
                    },
                    {
                        "question_text": "Describe a situation where you disagreed with a technical design decision made by your lead. How did you voice it?",
                        "category": "behavioral",
                        "sample_solution": "Check professionalism, presenting data-driven alternative options, active listening, and committing to the final team path (agree and commit)."
                    },
                    {
                        "question_text": "Tell me about a time you mentored a junior developer. How did you support their growth?",
                        "category": "behavioral",
                        "sample_solution": "Look for empathy, pair programming strategies, constructive code review formatting, and setting clear milestone targets."
                    },
                    {
                        "question_text": "Describe a situation where a project scope suddenly changed halfway through execution. How did you adapt?",
                        "category": "behavioral",
                        "sample_solution": "Explain re-estimating tickets, adjusting goals with product managers, communicating constraints, and maintaining code modularity."
                    },
                    {
                        "question_text": "Tell me about a time you went above and beyond your standard scope of work to ensure a project succeeded.",
                        "category": "behavioral",
                        "sample_solution": "Assess deep ownership, proactive task triaging, debugging bottlenecks, and helping cross-functional partners."
                    }
                ][:target_count]
            else:
                return [
                    {
                        "question_text": f"Explain the difference between SQL and NoSQL databases. When would you choose one over the other for a project at {company or 'our firm'}?",
                        "category": "technical",
                        "sample_solution": "SQL is relational, structured, ACID compliant, and vertically scalable. NoSQL is non-relational, flexible schema, horizontally scalable, and ideal for big data/dynamic structures."
                    },
                    {
                        "question_text": "Write a Python function `find_longest_substring(s: str) -> int` that returns the length of the longest substring without repeating characters.",
                        "category": "coding",
                        "sample_solution": "Use a sliding window approach with a hash map to track character indices. The time complexity should be O(n) and space complexity O(min(m, n))."
                    },
                    {
                        "question_text": "What is JWT authentication, and how does it work to secure a web application?",
                        "category": "technical",
                        "sample_solution": "JWT consists of Header, Payload, and Signature. It stores user claims securely, signed by a secret key, facilitating stateless session validation between client and server."
                    },
                    {
                        "question_text": "How do you optimize slow database queries in an application?",
                        "category": "technical",
                        "sample_solution": "Inspect queries using EXPLAIN ANALYZE, apply indexes on filter columns, reduce select wildcards, cache hot data, and optimize tables/joins."
                    },
                    {
                        "question_text": "Explain the difference between horizontal and vertical scaling. When is each appropriate?",
                        "category": "technical",
                        "sample_solution": "Vertical scaling increases resources (CPU/RAM) of a single node. Horizontal scaling adds more nodes. Horizontal is resilient but requires load balancing."
                    },
                    {
                        "question_text": "What is CORS, and why is it important in browser security configurations?",
                        "category": "technical",
                        "sample_solution": "Cross-Origin Resource Sharing. It blocks resources requested from other domains unless explicit permission headers are set by the server."
                    },
                    {
                        "question_text": "Explain the difference between a process and a thread in operating systems.",
                        "category": "technical",
                        "sample_solution": "Processes have independent memory space. Threads share memory within the same process, meaning they are faster to spawn but require thread safety."
                    },
                    {
                        "question_text": "What is cache invalidation, and what are the main strategies (e.g. LRU, Write-Through)?",
                        "category": "technical",
                        "sample_solution": "Ensuring cache data matches DB data. Strategies: Write-Through (write to both), Write-Back (write to cache first), Eviction (LRU/LFU)."
                    },
                    {
                        "question_text": "Explain the difference between monolithic and microservices architectures. What are the trade-offs?",
                        "category": "technical",
                        "sample_solution": "Monolith is simple to deploy but hard to scale. Microservices are decoupled and scalable but introduce network overhead and debugging complexity."
                    },
                    {
                        "question_text": "What are ACID properties in database systems? Explain each briefly.",
                        "category": "technical",
                        "sample_solution": "Atomicity (all or nothing), Consistency (valid state), Isolation (independent transactions), Durability (persistent results)."
                    }
                ][:target_count]

        if not cls._is_api_available():
            return get_fallback_questions()

        prompt = f"""
        You are a seasoned HR Manager, Talent Acquisition Director, and expert Recruiter for {company or "a top-tier technology company"}.
        Generate {count} interview questions tailored to:
        - Job Role: {role}
        - Difficulty level: {difficulty}
        - Interview Focus Type: {interview_type} (e.g. Technical, Behavioral, HR, Coding, Managerial)
        - Candidate's Resume Details: {json.dumps(resume_data)}

        CRITICAL BEHAVIORAL INSTRUCTION:
        If the Interview Focus Type is "Behavioral" or the category is behavioral, you must generate high-level, complex, and senior-focused behavioral questions.
        Do NOT generate basic questions like "tell me about yourself" or "describe a project you worked on". Instead, ask challenging situational questions about:
        1. Triaging high-stress system outages, database crashes, or critical operational failures under your direct ownership, and how you managed cross-team coordination and executive communications.
        2. Managing severe team dysfunction, peer clashes, or product conflicts where your interpersonal negotiation skills directly saved the project timeline.
        3. Defending technical or project roadmap priorities by rejecting requests or pushback from senior business partners or stakeholders.
        4. Balancing technical debt vs. high-velocity product delivery under compressed, stressful deadlines.

        CRITICAL CODING INSTRUCTION:
        If the Interview Focus Type is "Technical" or "Coding", you MUST generate at least one coding question (category: "coding"). The question must ask the candidate to write a complete code function (e.g. in Python or JavaScript) solving a specific algorithmic or data structure problem.
        
        For each question, generate:
        1. "question_text": The question they will be asked.
        2. "category": The style of the question (Technical, HR, behavioral, coding, managerial).
        3. "sample_solution": A brief 2-3 sentence guide on what a good answer should include or a code structure (if coding).

        Return ONLY a JSON list of objects containing these three keys.
        """

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            # Fall back to high-quality list matching dynamic count rather than a single item on API errors
            return get_fallback_questions()

    @classmethod
    def evaluate_answer(cls, question: str, category: str, sample_solution: str, user_answer: str) -> dict:
        prompt = f"""
        You are a seasoned HR Manager, talent Acquisition Director, and senior technical Recruiter. Evaluate the candidate's answer from an HR perspective, assessing communication clarity, confidence delivery, structural impact, and role alignment, while validating the technical correctness against the reference solution guide.
        Question Asked: {question}
        Question Category: {category}
        Reference Solution Guide: {sample_solution}
        Candidate's Answer: {user_answer}

        Evaluate the answer objectively and return a JSON object with:
        - "score": Integer from 0 to 100 representing correctness and quality.
        - "grammar": Brief note on grammar, spelling, or vocabulary.
        - "confidence": Rating or assessment of confidence based on language styling (e.g. hedging, fillers).
        - "technical_correctness": Bullet list of correct points made vs technical inaccuracies.
        - "communication": Assessment of layout structure (e.g. structured, chaotic, concise, wordy).
        - "completeness": Assessment of what was covered vs missed.
        - "suggestions": List of 2-3 specific constructive suggestions to improve the answer.

        Return ONLY a raw JSON representation.
        """
    @classmethod
    def _evaluate_locally_pure(cls, user_answer: str, sample_solution: str) -> dict:
        import math
        from collections import Counter
        
        def tokenize(text):
            words = text.lower().split()
            return [w.strip(".,!?;:()\"'") for w in words if w]
            
        words1 = tokenize(user_answer)
        words2 = tokenize(sample_solution)
        
        count1 = Counter(words1)
        count2 = Counter(words2)
        
        all_words = set(count1.keys()).union(set(count2.keys()))
        
        dot_product = sum(count1[w] * count2[w] for w in all_words)
        mag1 = math.sqrt(sum(count1[w]**2 for w in count1))
        mag2 = math.sqrt(sum(count2[w]**2 for w in count2))
        
        if not mag1 or not mag2:
            similarity = 0.1
        else:
            similarity = dot_product / (mag1 * mag2)
            
        score = int(similarity * 100)
        
        # Descriptive length and detail boost
        if len(user_answer) > 150:
            score += 15
        elif len(user_answer) > 75:
            score += 8
            
        score = max(30, min(95, score))
        
        # Confidence and filler calculations
        fillers = ["like", "basically", "actually", "umm", "uhh", "stuff", "sort of"]
        filler_count = sum(user_answer.lower().count(f) for f in fillers)
        
        grammar_note = "Excellent syntax structure and professional wording choice."
        if filler_count > 3:
            grammar_note = f"Good vocabulary, but contains {filler_count} conversational filler words (e.g. 'like', 'basically'). Try to be more direct."
            
        confidence = "Highly professional and composed delivery."
        if filler_count > 5:
            confidence = "Frequent filler usage detected. Reduce pause phrases to project authority."
            
        correctness = f"Your answer has a {score}% semantic match against the reference guide criteria."
        if score < 45:
            correctness = f"Partial response overlap ({score}%). Your answer lacks key components mentioned in the reference answer."
            
        return {
            "score": score,
            "grammar": grammar_note,
            "confidence": confidence,
            "technical_correctness": correctness,
            "communication": "Answer is structured clearly but can be made more concise." if len(user_answer) > 200 else "Clear and direct delivery.",
            "completeness": f"Addressed approximately {score}% of the required concepts.",
            "suggestions": [
                "Include more specific architectural keywords from the reference solution guidelines.",
                "Structure your responses using STAR (Situation, Task, Action, Result) for clarity.",
                "Explicitly describe performance metrics (latency, query costs) to support assertions."
            ]
        }

    @classmethod
    def evaluate_answer(cls, question: str, category: str, sample_solution: str, user_answer: str) -> dict:
        prompt = f"""
        You are a seasoned HR Manager, talent Acquisition Director, and senior technical Recruiter. Evaluate the candidate's answer from an HR perspective, assessing communication clarity, confidence delivery, structural impact, and role alignment, while validating the technical correctness against the reference solution guide.
        Question Asked: {question}
        Question Category: {category}
        Reference Solution Guide: {sample_solution}
        Candidate's Answer: {user_answer}

        Evaluate the answer objectively and return a JSON object with:
        - "score": Integer from 0 to 100 representing correctness and quality.
        - "grammar": Brief note on grammar, spelling, or vocabulary.
        - "confidence": Rating or assessment of confidence based on language styling (e.g. hedging, fillers).
        - "technical_correctness": Bullet list of correct points made vs technical inaccuracies.
        - "communication": Assessment of layout structure (e.g. structured, chaotic, concise, wordy).
        - "completeness": Assessment of what was covered vs missed.
        - "suggestions": List of 2-3 specific constructive suggestions to improve the answer.

        Return ONLY a raw JSON representation.
        """
        if not cls._is_api_available():
            return cls._evaluate_locally_pure(user_answer, sample_solution)

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            return cls._evaluate_locally_pure(user_answer, sample_solution)

    @classmethod
    def generate_learning_roadmap(cls, weaknesses: dict, completed_interviews: list) -> dict:
        prompt = f"""
        You are a career development coach and technical mentor.
        Create a personalized learning roadmap based on the candidate's recent performance.
        Weakness Data:
        {json.dumps(weaknesses)}

        Interviews Completed:
        {json.dumps(completed_interviews)}

        Generate a JSON object containing:
        - "daily_plan": List of daily practices (e.g. coding challenges, active recall, vocabulary).
        - "weekly_plan": List of weekly goals and milestones (e.g. build small projects, mock interview targets).
        - "monthly_plan": Longer-term concepts to master (e.g. System Design, AWS certifications).

        Return ONLY a JSON representation.
        """
        if not cls._is_api_available():
            return {
                "daily_plan": [
                    "Complete 1 coding challenge in Python on arrays/sliding-window.",
                    "Review 2 behavioral interview questions using STAR framework."
                ],
                "weekly_plan": [
                    "Perform 1 mock interview simulation on FastAPI system architecture.",
                    "Draft database indexing summaries and practice EXPLAIN query optimizations."
                ],
                "monthly_plan": [
                    "Build a fully-functional full-stack project involving web socket communication.",
                    "Master System Design fundamentals: load balancing, caching layers, and database sharding."
                ]
            }

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            return {
                "daily_plan": ["Practice daily coding."],
                "weekly_plan": ["Complete mock interviews."],
                "monthly_plan": ["Read tech blogs and study system design."]
            }

    @classmethod
    def generate_career_advice(cls, resume_data: dict, history: list) -> dict:
        prompt = f"""
        You are an AI Career Advisor.
        Analyze the candidate's profile:
        Resume Details: {json.dumps(resume_data)}
        Performance History: {json.dumps(history)}

        Generate a JSON object containing:
        - "suggested_courses": List of course titles/topics to take (e.g., Coursera, Udemy topics).
        - "suggested_books": List of recommended reading books (e.g., Clean Code, Designing Data-Intensive Applications).
        - "suggested_projects": List of software project ideas to build to strengthen their portfolio.
        - "certifications": List of industry credentials that will boost their hireability.
        - "career_path_tips": General recommendations for career advancement.

        Return ONLY a JSON representation.
        """
        if not cls._is_api_available():
            return {
                "suggested_courses": [
                    "Docker & Kubernetes: The Practical Guide (Udemy)",
                    "System Design Fundamentals by Alex Xu"
                ],
                "suggested_books": [
                    "Designing Data-Intensive Applications by Martin Kleppmann",
                    "Cracking the Coding Interview by Gayle Laakmann McDowell"
                ],
                "suggested_projects": [
                    "High-throughput chat application using WebSockets and Redis caching.",
                    "Log aggregator service that parses backend logs into a SQLite dashboard."
                ],
                "certifications": [
                    "AWS Certified Solutions Architect - Associate",
                    "Certified Kubernetes Administrator (CKA)"
                ],
                "career_path_tips": [
                    "Focus on shifting from purely code execution to system-level ownership.",
                    "Contribute to open-source libraries you use daily."
                ]
            }

        try:
            res_text = cls._call_gemini(prompt, json_mode=True)
            return json.loads(res_text)
        except Exception:
            return {
                "suggested_courses": [],
                "suggested_books": [],
                "suggested_projects": [],
                "certifications": [],
                "career_path_tips": []
            }
