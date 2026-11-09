import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const skillEntrySchema = new Schema(
  {
    skillId:    { type: Schema.Types.ObjectId, ref: 'SkillsTaxonomy', required: true },
    skillName:  { type: String, required: true },
    level:      { type: Number, min: 0, max: 100, default: 0 },  // 0–100 self-rated
  },
  { _id: false }
);

const evidenceSchema = new Schema(
  {
    type:   { type: String, enum: ['resume', 'github', 'mock', 'quiz', 'self'], default: 'resume' },
    source: { type: String, default: '' },
    detail: { type: String, default: '' },
    date:   { type: Date, default: Date.now },
  },
  { _id: false }
);

const verifiedSkillSchema = new Schema(
  {
    skillName:   { type: String, required: true },
    category:    { type: String, default: 'General' },
    proficiency: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'], default: 'intermediate' },
    score:       { type: Number, min: 0, max: 100, default: 50 },
    evidence:    [evidenceSchema],
    isVerified:  { type: Boolean, default: false },
  },
  { _id: false }
);

/**
 * @swagger
 * components:
 *   schemas:
 *     Profile:
 *       type: object
 *       properties:
 *         userId: { type: string }
 *         college: { type: string }
 *         branch: { type: string }
 *         cgpa: { type: number }
 */
const profileSchema = new Schema(
  {
    userId:             { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    college:            { type: String, trim: true, default: '' },
    branch:             { type: String, trim: true, default: '' },
    year:               { type: Number, min: 1, max: 6, default: null },
    cgpa:               { type: Number, min: 0, max: 10, default: null },
    headline:           { type: String, trim: true, default: '' },
    bio:                { type: String, trim: true, default: '' },
    goals:              [{ type: String, trim: true }],
    preferredRoles:     [{ type: String, trim: true }],
    selfRatedSkills:    [skillEntrySchema],
    skillsWithEvidence: [verifiedSkillSchema],
    languages:          [{ type: String }],
    location:           { type: String, default: '' },
    linkedIn:           { type: String, default: '' },
    github:             { type: String, default: '' },
    portfolio:          { type: String, default: '' },
    githubData: {
      username:     { type: String, default: '' },
      publicRepos:  { type: Number, default: 0 },
      languages:    [{ type: String }],
      topRepos:     [{
        name:        String,
        description: String,
        language:    String,
        stars:       Number,
        url:         String,
      }],
      importedAt:   { type: Date, default: null },
    },
    onboardingCompleted:{ type: Boolean, default: false },
    // Phase 17 — Mentor fields
    mentorId:           { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    targetCompany:      { type: String, default: '' },
    mentorNotes:        [{
      note:      { type: String },
      addedAt:   { type: Date, default: Date.now },
      mentorId:  { type: Schema.Types.ObjectId, ref: 'User' },
    }],
    // Phase 17 — Passport share token
    passportToken:      { type: String, default: null, index: true },
    passportTokenExpiry:{ type: Date, default: null },
  },
  { timestamps: true }
);

export default model('Profile', profileSchema);
