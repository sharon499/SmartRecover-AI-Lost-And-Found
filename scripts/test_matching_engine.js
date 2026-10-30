// Automated Test Suite for SmartRecover Intelligent AI Matching Engine
// Tests all 11 required scenarios from specification.

import { 
  evaluateMatchCandidate, 
  calculateImageSimilarity, 
  calculateSemanticDescriptionSimilarity, 
  calculateLocationSimilarity,
  MATCHING_CONFIG 
} from '../src/utils/aiMatcher.js';

import {
  evaluateAndSyncMatches,
  verifyMatch,
  rejectMatch,
  approveAndRewardCase,
  getPublicSolvedCases,
  CASE_STATUS
} from '../src/services/caseService.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    process.exitCode = 1;
  }
}

console.log('====================================================');
console.log('🤖 RUNNING AI MATCHING & GOVERNANCE TEST SUITE');
console.log('====================================================\n');

// -----------------------------------------------------------------
// TEST 1: Strong Match
// S24 phone with cracked screen in Library vs S24 phone with cracked screen in Library
// -----------------------------------------------------------------
console.log('--- Test 1: Strong Match ---');
const strongLost = {
  id: 'LOST-S24',
  itemName: 'Black Samsung Galaxy S24',
  description: 'Black phone with a cracked screen protector and a small scratch near the rear camera.',
  location: 'Main Library 2nd Floor',
  imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62'
};

const strongFound = {
  id: 'FOUND-S24',
  itemName: 'Samsung Galaxy S24 (Black)',
  description: 'Black phone with a cracked screen protector and a scratch near the rear camera.',
  location: 'Main Library Desk 14',
  imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62'
};

const res1 = evaluateMatchCandidate(strongLost, strongFound);
assert(res1.isEligible === true, 'Test 1: S24 pair identified as an eligible match');
assert(res1.confidenceScore >= 85, `Test 1: High confidence score (got ${res1.confidenceScore}%)`);
assert(res1.satisfiedCriteria.length >= 2, `Test 1: Meets >= 2 independent criteria (got ${res1.satisfiedCriteria.length}: ${res1.satisfiedCriteria.join(', ')})`);

// -----------------------------------------------------------------
// TEST 2: Weak Match / Common Words
// Generic "Black smartphone" in Library vs "Black smartphone" in Parking Area (No distinctive details)
// -----------------------------------------------------------------
console.log('\n--- Test 2: Weak Match / Common Words ---');
const weakFound = {
  id: 'FOUND-WEAK',
  itemName: 'Black smartphone',
  description: 'No distinctive details, black cellphone.',
  location: 'College Parking Area',
  imageUrl: 'https://images.unsplash.com/photo-different-unrelated-phone-999'
};

const res2 = evaluateMatchCandidate(strongLost, weakFound);
assert(res2.isEligible === false, 'Test 2: Generic weak match is correctly REJECTED');
assert(res2.satisfiedCriteria.length < 2, `Test 2: Satisfied criteria < 2 (got ${res2.satisfiedCriteria.length})`);

// -----------------------------------------------------------------
// TEST 3: Insufficient Evidence
// Only 1 criterion passes (e.g. image alone or location alone)
// -----------------------------------------------------------------
console.log('\n--- Test 3: Insufficient Evidence (Single Criterion Alone) ---');
const sameLocOnly = {
  id: 'FOUND-LOC-ONLY',
  itemName: 'Black Leather Wallet',
  description: 'Black wallet with cash notes and bus pass.',
  location: 'Main Library 2nd Floor',
  imageUrl: 'https://images.unsplash.com/photo-wallet-123'
};

const res3 = evaluateMatchCandidate(strongLost, sameLocOnly);
assert(res3.isEligible === false, 'Test 3: Phone vs Wallet rejected despite same location');

// -----------------------------------------------------------------
// TEST 4: No Match / Match Not Found
// Active report with 0 qualifying counterparts
// -----------------------------------------------------------------
console.log('\n--- Test 4: Match Not Found Status ---');
const syncRes1 = evaluateAndSyncMatches([strongLost], [weakFound], [], []);
assert(syncRes1.qualifyingMatches.length === 0, 'Test 4: Zero false potential matches created');
assert(syncRes1.unmatchedReports.length === 2, 'Test 4: Both reports marked as Match Not Found');
assert(syncRes1.unmatchedReports[0].status === CASE_STATUS.MATCH_NOT_FOUND, 'Test 4: Status is Match Not Found');

// -----------------------------------------------------------------
// TEST 5: New Report Re-evaluation
// When a matching found report arrives, previously unmatched lost report auto-matches
// -----------------------------------------------------------------
console.log('\n--- Test 5: New Report Automatic Re-evaluation ---');
const syncRes2 = evaluateAndSyncMatches([strongLost], [weakFound, strongFound], [], []);
assert(syncRes2.qualifyingMatches.length === 1, 'Test 5: Newly submitted counterpart automatically triggers potential match');
assert(syncRes2.qualifyingMatches[0].lostReportId === 'LOST-S24', 'Test 5: Matched with correct lost report');
assert(syncRes2.qualifyingMatches[0].foundReportId === 'FOUND-S24', 'Test 5: Matched with correct found report');

// -----------------------------------------------------------------
// TEST 6: Administrator Rejection
// Rejected pair terminates workflow and does not immediately reappear
// -----------------------------------------------------------------
console.log('\n--- Test 6: Administrator Rejection Workflow ---');
const matchRecord = syncRes2.qualifyingMatches[0];
const adminUser = { name: 'Prof. Dr. Admin Incharge', role: 'admin' };
const { updatedMatches: rejectedList, rejectedPairKey } = rejectMatch(
  matchRecord.matchId, 
  'Physical inspection revealed different color tone', 
  syncRes2.qualifyingMatches, 
  adminUser
);

assert(rejectedList[0].status === CASE_STATUS.REJECTED, 'Test 6: Status set to Rejected');
assert(rejectedList[0].rejectionReason.includes('different color tone'), 'Test 6: Rejection reason recorded');
assert(rejectedPairKey === 'FOUND-S24_LOST-S24' || rejectedPairKey === 'LOST-S24_FOUND-S24', 'Test 6: Rejected pair key generated');

// Re-evaluating with rejected blacklist prevents reappearance
const syncResAfterReject = evaluateAndSyncMatches([strongLost], [strongFound], [], [rejectedPairKey]);
assert(syncResAfterReject.qualifyingMatches.length === 0, 'Test 6: Rejected pair does NOT re-enter potential matches queue');

// -----------------------------------------------------------------
// TEST 7: Administrator Verification
// Reverifying in Complaint Hub moves case to Pending Approval
// -----------------------------------------------------------------
console.log('\n--- Test 7: Administrator Reverification Workflow ---');
const verifiedList = verifyMatch(matchRecord.matchId, syncRes2.qualifyingMatches, adminUser);
assert(verifiedList[0].status === CASE_STATUS.PENDING_APPROVAL, 'Test 7: Status transitioned to Pending Approval');
assert(verifiedList[0].verifiedBy === adminUser.name, 'Test 7: Admin verification logged');

// -----------------------------------------------------------------
// TEST 8: Final Approval & Good Samaritan Reward
// Admin clicks "Approve & Reward" -> Case marked Solved, voucher issued
// -----------------------------------------------------------------
console.log('\n--- Test 8: Final Approval & Reward Workflow ---');
const approvalRes = approveAndRewardCase(
  matchRecord.matchId, 
  verifiedList, 
  [strongLost], 
  [strongFound], 
  adminUser
);

assert(approvalRes.updatedMatches[0].status === CASE_STATUS.SOLVED, 'Test 8: Case status marked Solved');
assert(approvalRes.updatedMatches[0].solved === true, 'Test 8: Match solved flag set to true');
assert(approvalRes.updatedLostItems[0].status === 'Case Solved & Retrieved', 'Test 8: Lost report marked Solved & Retrieved');
assert(approvalRes.updatedFoundItems[0].status === 'Case Solved & Handed Over', 'Test 8: Found report marked Solved & Handed Over');
assert(approvalRes.newReward !== null, 'Test 8: Good Samaritan reward voucher issued to founder');

// -----------------------------------------------------------------
// TEST 9: Public Resolution Data Sanitization
// Public view displays solved cases while protecting personal user data
// -----------------------------------------------------------------
console.log('\n--- Test 9: Public Resolution & Privacy Protection ---');
const publicSolved = getPublicSolvedCases(approvalRes.updatedMatches);
assert(publicSolved.length === 1, 'Test 9: Solved case published to public AI Matching');
assert(publicSolved[0].status === 'Solved', 'Test 9: Public status is Solved');
assert(publicSolved[0].contactPhone === undefined, 'Test 9: Phone number NOT exposed publicly');
assert(publicSolved[0].contactEmail === undefined, 'Test 9: Email NOT exposed publicly');
assert(publicSolved[0].reportedByUsn === undefined, 'Test 9: Student USN NOT exposed publicly');

// -----------------------------------------------------------------
// TEST 10: Duplicate / Inverted Processing Prevention
// Evaluating reports repeatedly avoids duplicate or reversed records
// -----------------------------------------------------------------
console.log('\n--- Test 10: Duplicate Processing Prevention ---');
const syncTwice = evaluateAndSyncMatches([strongLost], [strongFound], approvalRes.updatedMatches, []);
assert(syncTwice.qualifyingMatches.length === 1, 'Test 10: No duplicate match records created on repeated sync');

// -----------------------------------------------------------------
// TEST 11: Failure & Edge Case Handling
// Corrupted / null data handled gracefully without crashes or false matches
// -----------------------------------------------------------------
console.log('\n--- Test 11: Failure & Corrupted Data Handling ---');
const resNull = evaluateMatchCandidate(null, strongFound);
assert(resNull.isEligible === false, 'Test 11: Null lost item handled safely');

const resEmpty = evaluateMatchCandidate({}, {});
assert(resEmpty.isEligible === false, 'Test 11: Empty objects handled safely without false match');

// -----------------------------------------------------------------
// TEST 12: Home Page Advertisement Board (Unsolved Cases & Removal on Solved)
// All unsolved lost & found cases appear on advertisement board; removed once solved
// -----------------------------------------------------------------
console.log('\n--- Test 12: Advertisement Board (Unsolved Cases & Removal Once Solved) ---');
const isCaseSolved = (item) => {
  if (!item) return false;
  if (item.solved === true) return true;
  const s = (item.status || '').toLowerCase();
  return (
    s.includes('solved') || 
    s.includes('retrieved') || 
    s.includes('handed over') || 
    s.includes('case solved') || 
    s.includes('closed')
  );
};

// Initial state: strongLost and strongFound are unsolved
const initialUnsolvedLost = [strongLost].filter(i => !isCaseSolved(i));
const initialUnsolvedFound = [strongFound].filter(i => !isCaseSolved(i));
assert(initialUnsolvedLost.length === 1, 'Test 12: Unsolved lost item present in advertisement board');
assert(initialUnsolvedFound.length === 1, 'Test 12: Unsolved found item present in advertisement board');

// Solved state: after approvalRes.updatedLostItems and approvalRes.updatedFoundItems
const postSolvedLost = approvalRes.updatedLostItems.filter(i => !isCaseSolved(i));
const postSolvedFound = approvalRes.updatedFoundItems.filter(i => !isCaseSolved(i));
assert(postSolvedLost.length === 0, 'Test 12: Solved lost item successfully REMOVED from advertisement board');
assert(postSolvedFound.length === 0, 'Test 12: Solved found item successfully REMOVED from advertisement board');

console.log('\n====================================================');
console.log(`🎉 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED!`);
console.log('====================================================');

if (passedTests !== totalTests) {
  process.exit(1);
}

