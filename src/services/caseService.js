// Backend Case Service & Business Logic for SmartRecover
// Enforces application constraints, status transitions, duplicate prevention,
// reward generation, and user privacy protection.

import { evaluateMatchCandidate } from '../utils/aiMatcher.js';

export const CASE_STATUS = {
  REPORT_SUBMITTED: 'Pending Admin Verification',
  SEARCHING: 'Searching AI Match',
  MATCH_NOT_FOUND: 'Match Not Found',
  POTENTIAL_MATCH: 'Potential Match',
  UNDER_VERIFICATION: 'Under Verification',
  PENDING_APPROVAL: 'Pending Approval',
  SOLVED: 'Solved',
  REJECTED: 'Rejected'
};

/**
 * Normalizes pair key to prevent duplicate, inverted, or redundant match records
 */
export function getPairKey(idA, idB) {
  if (!idA || !idB) return '';
  return [idA, idB].sort().join('_');
}

/**
 * Automatically evaluates all lost and found reports in real-time.
 * Enforces the strict minimum 2-criteria rule.
 * Identifies both Potential Matches and Match Not Found records.
 */
export function evaluateAndSyncMatches(lostItems = [], foundItems = [], existingMatches = [], rejectedPairs = []) {
  const rejectedSet = new Set(rejectedPairs || []);
  const processedPairKeys = new Set();
  const qualifyingMatches = [];
  const matchedLostIds = new Set();
  const matchedFoundIds = new Set();

  // Create lookup for existing matches to preserve advanced workflow status
  const existingMap = new Map();
  for (const m of existingMatches) {
    const key = getPairKey(m.lostReportId || m.lostItem?.id, m.foundReportId || m.foundItem?.id);
    if (key) existingMap.set(key, m);
  }

  // Active (unsolved) reports only
  const activeLost = lostItems.filter(item => !item.solved && item.status !== 'Case Solved & Retrieved');
  const activeFound = foundItems.filter(item => !item.solved && item.status !== 'Case Solved & Handed Over');

  for (const lost of activeLost) {
    for (const found of activeFound) {
      const pairKey = getPairKey(lost.id, found.id);
      if (processedPairKeys.has(pairKey)) continue;
      processedPairKeys.add(pairKey);

      // Skip previously rejected pairs unless reports changed
      if (rejectedSet.has(pairKey)) {
        continue;
      }

      // Check if match already existed and is in review, verified, or solved
      const existing = existingMap.get(pairKey);
      if (existing && [CASE_STATUS.UNDER_VERIFICATION, CASE_STATUS.PENDING_APPROVAL, CASE_STATUS.SOLVED, CASE_STATUS.REJECTED].includes(existing.status)) {
        qualifyingMatches.push(existing);
        matchedLostIds.add(lost.id);
        matchedFoundIds.add(found.id);
        continue;
      }

      // Run multi-factor evaluation
      const evaluation = evaluateMatchCandidate(lost, found);

      if (evaluation.isEligible) {
        matchedLostIds.add(lost.id);
        matchedFoundIds.add(found.id);

        const newMatchRecord = {
          matchId: existing?.matchId || `AIM-${Math.floor(1000 + Math.random() * 9000)}`,
          lostReportId: lost.id,
          foundReportId: found.id,
          lostItem: lost,
          foundItem: found,
          confidenceScore: evaluation.confidenceScore,
          similarityPercentage: evaluation.confidenceScore,
          imageScore: evaluation.imageScore,
          descriptionScore: evaluation.descriptionScore,
          locationScore: evaluation.locationScore,
          satisfiedCriteria: evaluation.satisfiedCriteria,
          breakdown: evaluation.breakdown,
          status: existing?.status || CASE_STATUS.POTENTIAL_MATCH,
          evaluationTimestamp: existing?.evaluationTimestamp || new Date().toISOString(),
          verifiedBy: existing?.verifiedBy || null,
          verificationDate: existing?.verificationDate || null,
          approvedBy: existing?.approvedBy || null,
          approvalDate: existing?.approvalDate || null,
          rejectionReason: existing?.rejectionReason || null,
          actionHistory: existing?.actionHistory || [
            {
              action: 'AI_EVALUATION_COMPLETED',
              timestamp: new Date().toISOString(),
              note: `Identified as Potential Match with ${evaluation.confidenceScore}% confidence. Satisfied criteria: ${evaluation.satisfiedCriteria.join(' + ')}`
            }
          ]
        };

        qualifyingMatches.push(newMatchRecord);
      }
    }
  }

  // Preserve any already solved or historical matches not in the active loop
  for (const m of existingMatches) {
    const key = getPairKey(m.lostReportId || m.lostItem?.id, m.foundReportId || m.foundItem?.id);
    if (!processedPairKeys.has(key)) {
      qualifyingMatches.push(m);
    }
  }

  // Sort qualifying matches from highest to lowest confidence score
  qualifyingMatches.sort((a, b) => (b.confidenceScore || 0) - (a.confidenceScore || 0));

  // Determine Match Not Found records for active reports with 0 qualifying candidates
  const unmatchedReports = [];

  for (const lost of activeLost) {
    if (!matchedLostIds.has(lost.id)) {
      unmatchedReports.push({
        reportId: lost.id,
        type: 'Lost Item Report',
        item: lost,
        status: CASE_STATUS.MATCH_NOT_FOUND,
        evaluatedAgainstCount: activeFound.length,
        reason: activeFound.length === 0 
          ? 'No found item reports submitted in campus database yet.' 
          : `Evaluated against ${activeFound.length} campus found items. No report satisfied the minimum 2-independent-criteria rule.`
      });
    }
  }

  for (const found of activeFound) {
    if (!matchedFoundIds.has(found.id)) {
      unmatchedReports.push({
        reportId: found.id,
        type: 'Found Item Report',
        item: found,
        status: CASE_STATUS.MATCH_NOT_FOUND,
        evaluatedAgainstCount: activeLost.length,
        reason: activeLost.length === 0 
          ? 'No lost item complaints submitted in campus database yet.' 
          : `Evaluated against ${activeLost.length} campus lost items. No report satisfied the minimum 2-independent-criteria rule.`
      });
    }
  }

  return {
    qualifyingMatches,
    unmatchedReports
  };
}

/**
 * Stage 4: Administrator Reverification
 * Transitions match from Potential Match / Under Verification to Pending Approval
 */
export function verifyMatch(matchId, matches = [], adminUser = {}) {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  }) + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return matches.map(match => {
    if (match.matchId === matchId) {
      return {
        ...match,
        status: CASE_STATUS.PENDING_APPROVAL,
        verifiedBy: adminUser.name || 'Campus Security Administrator',
        verificationDate: formattedDate,
        actionHistory: [
          ...(match.actionHistory || []),
          {
            action: 'ADMIN_VERIFIED',
            by: adminUser.name || 'Campus Administrator',
            timestamp: now.toISOString(),
            note: 'Administrator completed side-by-side evidence inspection and confirmed match validity. Moved to Pending Approval queue.'
          }
        ]
      };
    }
    return match;
  });
}

/**
 * Stage 4: Administrator Rejection
 * Rejects a potential match and adds to rejected pairs blacklist
 */
export function rejectMatch(matchId, reason = 'Evidence does not match physical object', matches = [], adminUser = {}) {
  const now = new Date();
  let rejectedPairKey = null;

  const updatedMatches = matches.map(match => {
    if (match.matchId === matchId) {
      rejectedPairKey = getPairKey(match.lostReportId || match.lostItem?.id, match.foundReportId || match.foundItem?.id);
      return {
        ...match,
        status: CASE_STATUS.REJECTED,
        rejectionReason: reason,
        rejectedBy: adminUser.name || 'Campus Administrator',
        rejectionDate: now.toISOString(),
        actionHistory: [
          ...(match.actionHistory || []),
          {
            action: 'ADMIN_REJECTED',
            by: adminUser.name || 'Campus Administrator',
            timestamp: now.toISOString(),
            reason,
            note: `Match rejected by Admin. Reason: ${reason}. Workflow terminated for this pair.`
          }
        ]
      };
    }
    return match;
  });

  return {
    updatedMatches,
    rejectedPairKey
  };
}

/**
 * Stage 4: Request More Information
 */
export function requestMoreInfo(matchId, inquiry = 'Please provide serial number or distinctive markings', matches = [], adminUser = {}) {
  const now = new Date();

  return matches.map(match => {
    if (match.matchId === matchId) {
      return {
        ...match,
        status: CASE_STATUS.UNDER_VERIFICATION,
        inquiryNote: inquiry,
        actionHistory: [
          ...(match.actionHistory || []),
          {
            action: 'MORE_INFO_REQUESTED',
            by: adminUser.name || 'Campus Administrator',
            timestamp: now.toISOString(),
            note: `Admin requested additional proof: "${inquiry}"`
          }
        ]
      };
    }
    return match;
  });
}

/**
 * Stage 5 -> 6: Final Approval & Reward
 * Marks case as Solved, updates item records, issues reward voucher, records approval
 */
export function approveAndRewardCase(matchId, matches = [], lostItems = [], foundItems = [], adminUser = {}) {
  const targetMatch = matches.find(m => m.matchId === matchId);
  if (!targetMatch) {
    throw new Error('Case not found');
  }

  // Safety Constraint: Validate that case is in Pending Approval or has passed admin verification
  if (targetMatch.status !== CASE_STATUS.PENDING_APPROVAL && !targetMatch.verifiedBy) {
    throw new Error('Validation Failed: Case must pass Administrator Reverification before final approval.');
  }

  // Prevent duplicate approvals
  if (targetMatch.status === CASE_STATUS.SOLVED || targetMatch.solved) {
    throw new Error('Case is already marked as Solved and approved.');
  }

  const now = new Date();
  const resolutionDate = now.toISOString().split('T')[0];
  const formattedTime = now.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });

  const lostId = targetMatch.lostReportId || targetMatch.lostItem?.id;
  const foundId = targetMatch.foundReportId || targetMatch.foundItem?.id;

  // 1. Update Match Record
  const updatedMatches = matches.map(m => {
    if (m.matchId === matchId) {
      return {
        ...m,
        status: CASE_STATUS.SOLVED,
        solved: true,
        approvedBy: adminUser.name || 'Prof. Dr. Admin Incharge',
        approvalDate: formattedTime,
        resolutionDate,
        actionHistory: [
          ...(m.actionHistory || []),
          {
            action: 'APPROVED_AND_REWARDED',
            by: adminUser.name || 'Campus Administrator',
            timestamp: now.toISOString(),
            note: `Final authorization granted. Case officially marked as Solved. Reward coupon generated for founder.`
          }
        ]
      };
    }
    return m;
  });

  // 2. Update Lost Items
  const updatedLostItems = lostItems.map(item => {
    if (item.id === lostId) {
      return {
        ...item,
        status: 'Case Solved & Retrieved',
        solved: true,
        resolutionDate,
        solutionNote: `Asset successfully retrieved and verified with Found Item (${foundId}). Case marked Solved by Admin.`
      };
    }
    return item;
  });

  // 3. Update Found Items
  const updatedFoundItems = foundItems.map(item => {
    if (item.id === foundId) {
      return {
        ...item,
        status: 'Case Solved & Handed Over',
        solved: true,
        rewardClaimed: true,
        resolutionDate,
        solutionNote: `Asset handed over to verified owner (${lostId}). Reward voucher issued to founder.`
      };
    }
    return item;
  });

  // 4. Generate Founder Good Samaritan Reward
  const founderUsn = targetMatch.foundItem?.foundByUsn || targetMatch.foundItem?.usn || 'STUDENT';
  const newReward = {
    id: `RWD-${Math.floor(1000 + Math.random() * 9000)}`,
    code: `HERO-${Math.floor(1000 + Math.random() * 9000)}-FREE-COFFEE`,
    title: 'Free Coffee & Snack Voucher',
    discount: '100% OFF (₹80 Value)',
    description: `Good Samaritan reward for verified handover of "${targetMatch.foundItem?.itemName || targetMatch.foundItem?.name || 'Asset'}"`,
    itemReported: targetMatch.foundItem?.itemName || targetMatch.foundItem?.name || 'Asset',
    awardedToUsn: founderUsn,
    usn: founderUsn,
    date: resolutionDate,
    validity: 'Valid for 30 days at Central Campus Canteen',
    matchId
  };

  return {
    updatedMatches,
    updatedLostItems,
    updatedFoundItems,
    newReward
  };
}

/**
 * Stage 7: Public Resolution Data Sanitization
 * Strictly protects users' personal information (no phone, email, USN, or private claim details).
 */
export function getPublicSolvedCases(matches = []) {
  return matches
    .filter(m => m.status === CASE_STATUS.SOLVED || m.solved === true)
    .map(m => {
      // Generalize location for public display
      const genLostLocation = m.lostItem?.location 
        ? m.lostItem.location.split('-')[0].trim() + ' Zone' 
        : 'Campus Grounds';
      const genFoundLocation = m.foundItem?.location 
        ? m.foundItem.location.split('-')[0].trim() + ' Zone' 
        : 'Campus Grounds';

      return {
        matchId: m.matchId,
        itemName: m.lostItem?.itemName || m.lostItem?.name || m.foundItem?.itemName || 'Campus Asset',
        category: m.lostItem?.category || m.foundItem?.category || 'General',
        briefDescription: m.lostItem?.description || m.foundItem?.description || 'Item successfully recovered on campus.',
        lostLocation: genLostLocation,
        foundLocation: genFoundLocation,
        imageUrl: m.lostItem?.imageUrl || m.foundItem?.imageUrl || null,
        confidenceScore: m.confidenceScore || m.similarityPercentage || 85,
        resolutionDate: m.resolutionDate || m.approvalDate || 'Recently Resolved',
        verifiedBy: m.verifiedBy || 'Campus Security & Administration',
        approvedBy: m.approvedBy || 'Administration Head',
        status: 'Solved',
        breakdown: m.breakdown || null
      };
    });
}
