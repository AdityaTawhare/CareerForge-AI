import { Navigate } from 'react-router-dom';

/** /app/resume/upload → redirect to the Resume Hub (which has the upload dropzone built in) */
export default function ResumeUpload() {
  return <Navigate to="/app/resume" replace />;
}
