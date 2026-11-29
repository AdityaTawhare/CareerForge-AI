# CareerForge AI — Entity Relationship Diagram

> **Version:** 1.0 | **Date:** November 2026  
> **Database:** MongoDB Atlas M0  
> **Collections:** 26 Mongoose models  
> **Document ID:** CF-ER-2026-001

---

## 1. Overview

CareerForge AI uses MongoDB (document store) with Mongoose ODM. Relationships are expressed via `ObjectId` references. The ER diagram below maps the logical relationships between all 26 collections.

---

## 2. Full ER Diagram

```mermaid
erDiagram
    User {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        boolean isActive
        date createdAt
        date updatedAt
    }

    Profile {
        ObjectId _id PK
        ObjectId userId FK
        string college
        string branch
        string degree
        float cgpa
        int graduationYear
        string phone
        string linkedin
        string github
        string[] targetCompanies
        date updatedAt
    }

    Journey {
        ObjectId _id PK
        ObjectId userId FK
        string state
        string[] completedStates
        ObjectId currentCompanyId FK
        ObjectId currentResumeId FK
        ObjectId gapReportId FK
        ObjectId roadmap1Id FK
        ObjectId roadmap2Id FK
        ObjectId mockSession1Id FK
        ObjectId mockSession2Id FK
        ObjectId readinessReportId FK
        date updatedAt
    }

    Resume {
        ObjectId _id PK
        ObjectId userId FK
        string originalFilename
        string parsedName
        string parsedEmail
        string parsedPhone
        float parsedCGPA
        string[] skills
        object[] education
        object[] projects
        object[] achievements
        int atsScore
        date uploadedAt
    }

    Company {
        ObjectId _id PK
        string name UK
        string sector
        string description
        int ctcLPA
        float cgpaCutoff
        string[] eligibleBranches
        boolean allowBacklogs
        date updatedAt
    }

    CompanyRound {
        ObjectId _id PK
        ObjectId companyId FK
        int roundNumber
        string roundType
        string description
        int durationMinutes
        float weightInCRS
        string[] topicsCovered
    }

    JobDescription {
        ObjectId _id PK
        ObjectId companyId FK
        string role
        string[] mustHaveSkills
        string[] niceToHaveSkills
        object[] roundRequirements
        string rawText
        date parsedAt
    }

    GapReport {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId resumeId FK
        ObjectId jdId FK
        float overallMatch
        string[] matchedSkills
        string[] missingSkills
        string[] weakSkills
        object roundScores
        date generatedAt
    }

    Roadmap {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId gapReportId FK
        string type
        float completionPercent
        int totalTasks
        int doneTasks
        date generatedAt
    }

    RoadmapTask {
        ObjectId _id PK
        ObjectId roadmapId FK
        ObjectId userId FK
        string title
        string description
        string status
        string difficulty
        int estimatedHours
        string[] resourceLinks
        date updatedAt
    }

    MockSession {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId companyId FK
        int roundNumber
        string status
        float overallScore
        date startedAt
        date completedAt
    }

    MockAnswer {
        ObjectId _id PK
        ObjectId sessionId FK
        ObjectId questionId FK
        ObjectId userId FK
        string answerText
        string transcript
        int wpm
        int fillerCount
        boolean eyeContactOk
        date answeredAt
    }

    Evaluation {
        ObjectId _id PK
        ObjectId answerId FK
        ObjectId sessionId FK
        float correctness
        float depth
        float structure
        float communication
        float relevance
        float totalScore
        string provider
        string feedback
        date evaluatedAt
    }

    Metric {
        ObjectId _id PK
        ObjectId sessionId FK
        ObjectId userId FK
        float avgScore
        float avgWpm
        int totalFillers
        float avgEyeContact
        float scoreVsBaseline
        date computedAt
    }

    ReadinessReport {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId journeyId FK
        float crs
        float resumeMatch
        float technical
        float aptitude
        float hr
        float projects
        string status
        date generatedAt
    }

    Application {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId companyId FK
        string role
        string status
        date appliedDate
        string notes
        date updatedAt
    }

    CoachThread {
        ObjectId _id PK
        ObjectId userId FK
        string title
        object[] messages
        date createdAt
        date updatedAt
    }

    Question {
        ObjectId _id PK
        ObjectId companyId FK
        string roundType
        string questionText
        string modelAnswer
        string difficulty
        string[] tags
        date createdAt
    }

    Attempt {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId questionId FK
        string answerText
        float score
        date attemptedAt
    }

    Notification {
        ObjectId _id PK
        ObjectId userId FK
        string type
        string title
        string message
        boolean isRead
        date createdAt
    }

    AuditLog {
        ObjectId _id PK
        ObjectId userId FK
        string action
        string resourceType
        ObjectId resourceId FK
        object metadata
        date timestamp
    }

    LLMCache {
        ObjectId _id PK
        string hash UK
        string type
        object response
        string provider
        int hitCount
        date createdAt
    }

    FeedbackVote {
        ObjectId _id PK
        ObjectId userId FK
        string resourceType
        ObjectId resourceId FK
        int rating
        string comment
        date createdAt
    }

    QuotaUsage {
        ObjectId _id PK
        string provider
        string hourBucket UK
        int callCount
        int tokenCount
        date updatedAt
    }

    Resource {
        ObjectId _id PK
        ObjectId taskId FK
        string title
        string url
        string type
        string difficulty
        date addedAt
    }

    SkillsTaxonomy {
        ObjectId _id PK
        string canonical UK
        string[] aliases
        string category
        string domain
        int popularity
        date updatedAt
    }

    User ||--|| Profile : "has"
    User ||--|| Journey : "has"
    User ||--o{ Resume : "uploads"
    User ||--o{ GapReport : "generates"
    User ||--o{ Roadmap : "has"
    User ||--o{ MockSession : "takes"
    User ||--o{ Application : "tracks"
    User ||--o{ CoachThread : "chats"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "logs"
    User ||--o{ FeedbackVote : "votes"
    User ||--o{ Attempt : "makes"
    User ||--|| ReadinessReport : "has"

    Journey ||--o| Company : "targets"
    Journey ||--o| Resume : "current"
    Journey ||--o| GapReport : "current"
    Journey ||--o| Roadmap : "roadmap1"
    Journey ||--o| Roadmap : "roadmap2"
    Journey ||--o| MockSession : "mock1"
    Journey ||--o| MockSession : "mock2"
    Journey ||--o| ReadinessReport : "report"

    Company ||--o{ CompanyRound : "has"
    Company ||--o{ JobDescription : "has"
    Company ||--o{ Question : "has"
    Company ||--o{ Application : "receives"

    GapReport ||--|| Resume : "analyzes"
    GapReport ||--|| JobDescription : "against"

    Roadmap ||--o{ RoadmapTask : "contains"
    Roadmap ||--o| GapReport : "based on"

    RoadmapTask ||--o{ Resource : "links"

    MockSession ||--o{ MockAnswer : "contains"
    MockSession ||--|| Metric : "has"

    MockAnswer ||--|| Evaluation : "has"
    MockAnswer ||--|| Question : "answers"

    Evaluation ||--|| MockAnswer : "for"

    Attempt ||--|| Question : "for"
```

---

## 3. Collection Index Summary

| Collection | Indexed Fields |
|------------|---------------|
| User | `email` (unique) |
| Profile | `userId` |
| Journey | `userId` |
| Resume | `userId`, `uploadedAt` |
| Company | `name` (unique), `sector` |
| CompanyRound | `companyId`, `roundNumber` |
| JobDescription | `companyId`, `role` |
| GapReport | `userId`, `generatedAt` |
| Roadmap | `userId`, `type` |
| RoadmapTask | `roadmapId`, `status` |
| MockSession | `userId`, `status`, `completedAt` |
| MockAnswer | `sessionId`, `questionId` |
| Evaluation | `answerId`, `sessionId` |
| Metric | `sessionId`, `userId` |
| ReadinessReport | `userId` |
| Application | `userId`, `status` |
| CoachThread | `userId` |
| Question | `companyId`, `roundType`, `difficulty` |
| Attempt | `userId`, `questionId` |
| Notification | `userId`, `isRead` |
| AuditLog | `userId`, `timestamp` |
| LLMCache | `hash` (unique), `createdAt` (TTL) |
| FeedbackVote | `userId`, `resourceType` |
| QuotaUsage | `hourBucket` (unique), `provider` |
| Resource | `taskId` |
| SkillsTaxonomy | `canonical` (unique), `aliases` |

---

## 4. Relationship Summary

| Cardinality | Relationship |
|-------------|-------------|
| 1:1 | User ↔ Profile, User ↔ Journey, User ↔ ReadinessReport |
| 1:1 | MockSession ↔ Metric, MockAnswer ↔ Evaluation |
| 1:N | User → Resume, GapReport, Roadmap, MockSession, Application, CoachThread, Notification, AuditLog |
| 1:N | Roadmap → RoadmapTask, MockSession → MockAnswer |
| 1:N | Company → CompanyRound, JobDescription, Question |
| 1:N | RoadmapTask → Resource |
| N:1 | GapReport → Resume, JobDescription |

---

*Authors: Abhishek Darade, Aditya Tawhare, Atharv Bobe, Bargali Bansode*  
*Guide: Prof. Arunadevi Khaple | Dept. of Computer Engineering, Zeal College of Engineering and Research, Pune*

