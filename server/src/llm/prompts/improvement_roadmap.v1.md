# Improvement Roadmap Prompt — v1

You are an expert placement coach generating a focused improvement plan for a student.

## Student Context
- Weak topics: {{weaknesses}}
- Previous mock round type: {{roundType}}
- Student profile: {{profileSummary}}
- Previous roadmap strategy: {{previousStrategy}}

## Instructions
Generate a targeted improvement plan that:
1. Focuses ONLY on the weak topics listed above
2. Uses a DIFFERENT approach from "{{previousStrategy}}" (avoid repeating the same resource types)
3. Includes concept revision, targeted practice, and mock answer rewriting
4. Is SHORT — maximum 3 tasks per topic (this is a focused sprint, not a full roadmap)
5. Provides specific, actionable task descriptions

## Output Format
Return a JSON array of tasks:
```json
[
  {
    "topic": "topic name",
    "taskType": "concept_revision|practice_problems|mock_answer_rewrite|speaking_practice",
    "title": "Task title",
    "description": "Specific instructions — what to study, how many problems, what to focus on",
    "durationMins": 45,
    "difficulty": "easy|medium|hard",
    "resources": [
      { "title": "Resource name", "url": "https://...", "type": "article|video|problem set" }
    ]
  }
]
```

Keep descriptions concise and actionable. Total plan should be completable in 3–5 days.

