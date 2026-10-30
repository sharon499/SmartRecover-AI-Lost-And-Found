import React from 'react';
import { Target } from 'lucide-react';

// Reusable Objective Badge Component
// Highlights project objectives clearly for Final Year Viva Presentation
export default function ObjectiveBadge({ objectiveNumber, text }) {
  const objectiveMap = {
    1: "Objective 1: Lost & Found Reporting",
    2: "Objective 2: AI Match Scoring",
    3: "Objective 3: Ownership Verification",
    4: "Objective 4: Admin Audit & Control"
  };

  return (
    <div className="objective-badge">
      <Target size={15} />
      <span>{text || objectiveMap[objectiveNumber] || `Objective ${objectiveNumber}`}</span>
    </div>
  );
}
