import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MatchNotificationPopup from './components/MatchNotificationPopup';
import AutoVanishingToast from './components/AutoVanishingToast';
import ScratchCardModal from './components/ScratchCardModal';

// Page Components
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import ReportLost from './pages/ReportLost';
import ReportFound from './pages/ReportFound';
import MyActivities from './pages/MyActivities';
import AIMatch from './pages/AIMatch';
import ClaimVerification from './pages/ClaimVerification';
import AdminDashboard from './pages/AdminDashboard';
import About from './pages/About';

// Persistent Storage Utilities & AI Matcher
import { 
  STORAGE_KEYS, 
  saveToStorage, 
  getInitialUsers,
  getInitialLostItems, 
  getInitialFoundItems, 
  getInitialClaims, 
  getInitialRewards, 
  getInitialAiMatches, 
  getInitialUser,
  getInitialNotifications,
  getInitialRejectedPairs,
  clearAllCasesFromStorage
} from './utils/storage';
import { checkItemsMatch, calculateDualDescriptionScore } from './utils/aiMatcher';
import { 
  evaluateAndSyncMatches, 
  verifyMatch, 
  rejectMatch, 
  requestMoreInfo, 
  approveAndRewardCase, 
  getPublicSolvedCases,
  CASE_STATUS 
} from './services/caseService';

export default function App() {
  const [registeredUsers, setRegisteredUsers] = useState(() => getInitialUsers());
  const [currentUser, setCurrentUser] = useState(() => getInitialUser());
  const [lostItems, setLostItems] = useState(() => getInitialLostItems());
  const [foundItems, setFoundItems] = useState(() => getInitialFoundItems());
  const [claims, setClaims] = useState(() => getInitialClaims());
  const [userRewards, setUserRewards] = useState(() => getInitialRewards());
  const [aiMatches, setAiMatches] = useState(() => getInitialAiMatches());
  const [notifications, setNotifications] = useState(() => getInitialNotifications());
  const [rejectedPairs, setRejectedPairs] = useState(() => getInitialRejectedPairs());
  const [unmatchedReports, setUnmatchedReports] = useState([]);

  // Active popups
  const [activeMatchAlert, setActiveMatchAlert] = useState(null);
  const [activeToastNotification, setActiveToastNotification] = useState(null);
  const [openedScratchCard, setOpenedScratchCard] = useState(null);

  // Sync all state to localStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.USERS, registeredUsers);
  }, [registeredUsers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.LOST_ITEMS, lostItems);
  }, [lostItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.FOUND_ITEMS, foundItems);
  }, [foundItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CLAIMS, claims);
  }, [claims]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REWARDS, userRewards);
  }, [userRewards]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.AI_MATCHES, aiMatches);
  }, [aiMatches]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CURRENT_USER, currentUser);
  }, [currentUser]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PENDING_NOTIFICATIONS, notifications);
  }, [notifications]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REJECTED_PAIRS, rejectedPairs);
  }, [rejectedPairs]);

  // Check if current logged in student has an unread notification to show as auto-vanishing popup (3s)
  useEffect(() => {
    if (currentUser && currentUser.role === 'student' && notifications.length > 0) {
      const userNotif = notifications.find(
        n => n.usn && n.usn.toUpperCase() === currentUser.usn.toUpperCase() && !n.displayed
      );

      if (userNotif) {
        setActiveToastNotification(userNotif);
        // Mark as displayed so it doesn't loop
        setNotifications(prev => prev.map(n => n.id === userNotif.id ? { ...n, displayed: true } : n));
      }
    }
  }, [currentUser, notifications]);

  const handleLogin = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const handleRegister = (newUser) => {
    setRegisteredUsers(prev => [newUser, ...prev]);
    setCurrentUser(newUser);
  };

  const handleAddLostItem = (newItem) => {
    setLostItems(prev => [newItem, ...prev]);
  };

  const handleAddFoundItem = (newItem) => {
    setFoundItems(prev => [newItem, ...prev]);
  };

  const handleAddClaim = (newClaim) => {
    setClaims(prev => [newClaim, ...prev]);
  };

  const handleClearAllCases = () => {
    setLostItems([]);
    setFoundItems([]);
    setAiMatches([]);
    setClaims([]);
    setUserRewards([]);
    setNotifications([]);
    setRejectedPairs([]);
    setUnmatchedReports([]);
    setActiveMatchAlert(null);
    setActiveToastNotification(null);
    clearAllCasesFromStorage();
    saveToStorage(STORAGE_KEYS.REJECTED_PAIRS, []);
  };

  // Automatic AI Matching System: Runs automatically whenever new reports are submitted,
  // evaluates new reports against all available counterparts, enforces the strict 2-criteria rule,
  // ranks qualifying matches by confidence, and updates unmatched reports with 'Match Not Found'.
  useEffect(() => {
    const { qualifyingMatches, unmatchedReports: unmatched } = evaluateAndSyncMatches(
      lostItems,
      foundItems,
      aiMatches,
      rejectedPairs
    );

    const matchesChanged = 
      qualifyingMatches.length !== aiMatches.length ||
      qualifyingMatches.some((qm, idx) => {
        const em = aiMatches[idx];
        return !em || qm.matchId !== em.matchId || qm.status !== em.status || qm.confidenceScore !== em.confidenceScore;
      });

    if (matchesChanged) {
      setAiMatches(qualifyingMatches);
    }
    setUnmatchedReports(unmatched);
  }, [lostItems, foundItems, rejectedPairs]);

  // Stage 4: Admin Reverification Handlers
  const handleVerifyMatch = (matchId) => {
    const updated = verifyMatch(matchId, aiMatches, currentUser || { name: 'Campus Administrator' });
    setAiMatches(updated);
  };

  const handleRejectMatch = (matchId, reason) => {
    const { updatedMatches, rejectedPairKey } = rejectMatch(
      matchId, 
      reason, 
      aiMatches, 
      currentUser || { name: 'Campus Administrator' }
    );
    setAiMatches(updatedMatches);
    if (rejectedPairKey) {
      setRejectedPairs(prev => [...new Set([...prev, rejectedPairKey])]);
    }
  };

  const handleRequestMoreInfo = (matchId, inquiry) => {
    const updated = requestMoreInfo(matchId, inquiry, aiMatches, currentUser || { name: 'Campus Administrator' });
    setAiMatches(updated);
  };

  // Stage 6: Final Approval & Reward Handler
  const handleApproveAndReward = (matchId) => {
    try {
      const result = approveAndRewardCase(
        matchId, 
        aiMatches, 
        lostItems, 
        foundItems, 
        currentUser || { name: 'Prof. Dr. Admin Incharge' }
      );
      setAiMatches(result.updatedMatches);
      setLostItems(result.updatedLostItems);
      setFoundItems(result.updatedFoundItems);
      if (result.newReward) {
        setUserRewards(prev => [result.newReward, ...prev]);
        setNotifications(prev => [
          {
            id: `NOTIF-${Math.floor(1000 + Math.random() * 9000)}`,
            usn: result.newReward.awardedToUsn,
            title: '🎁 Good Samaritan Reward Unlocked!',
            headline: `Admin Approved: "${result.newReward.itemReported}"`,
            message: `Your reported found item was verified and retrieved by the owner. A Reward Scratch Card has been added to your account!`,
            coupon: result.newReward,
            date: result.newReward.date,
            displayed: false
          },
          ...prev
        ]);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMarkItemSolved = (matchOrItemId) => {
    handleApproveAndReward(matchOrItemId);
  };

  // ADMIN ACTION 1: Approve Found Item & Issue Reward Scratch Card to founder, and Notify Lost Item Reporter if matched
  const handleApproveFoundItem = (foundItem) => {
    // 1. Update found item status
    setFoundItems(prev => prev.map(item => 
      item.id === foundItem.id 
        ? { 
            ...item, 
            adminApproved: true, 
            status: 'Approved & Available for Match', 
            rewardClaimed: true,
            solutionNote: 'Item verified and deposited at Security Desk. Reward Scratch Card granted to founder.'
          } 
        : item
    ));

    // 2. Generate reward coupon for the student who found the item
    const founderUsn = foundItem.foundByUsn || foundItem.usn || foundItem.reportedByUsn || 'STUDENT';
    const newReward = {
      id: `RWD-${Math.floor(1000 + Math.random() * 9000)}`,
      code: `HERO-${Math.floor(1000 + Math.random() * 9000)}-FREE-COFFEE`,
      title: 'Free Coffee & Snack Voucher',
      discount: '100% OFF (₹80 Value)',
      description: `Awarded for turning in verified found item: "${foundItem.itemName}"`,
      itemReported: foundItem.itemName,
      awardedToUsn: founderUsn,
      usn: founderUsn,
      date: new Date().toISOString().split('T')[0],
      validity: 'Valid for 30 days at Central Campus Canteen'
    };

    setUserRewards(prev => [newReward, ...prev]);

    // 3. Notification for the FOUND item reporter (Founder)
    const founderNotification = {
      id: `NOTIF-${Math.floor(1000 + Math.random() * 9000)}`,
      usn: founderUsn,
      title: '🎁 Good Samaritan Reward Unlocked!',
      headline: `Admin Approved: "${foundItem.itemName}"`,
      message: `Your reported found item was verified by Admin. A Reward Scratch Card has been added to your account!`,
      coupon: newReward,
      date: new Date().toISOString().split('T')[0],
      displayed: false
    };

    setNotifications(prev => [founderNotification, ...prev]);

    // 4. Check if this approved found item matches any lost items reported by other students
    for (const lost of lostItems) {
      const matchResult = checkItemsMatch(lost, foundItem);
      if (matchResult) {
        triggerMatchPair(lost, foundItem, matchResult);
        break;
      }
    }
  };

  // ADMIN ACTION 2: Approve Lost Item for AI Matching Search
  const handleApproveLostItem = (lostItem) => {
    // 1. Update lost item status
    setLostItems(prev => prev.map(item => 
      item.id === lostItem.id 
        ? { 
            ...item, 
            adminApproved: true, 
            status: 'Searching AI Match',
            solutionNote: 'Report verified by Admin. System actively scanning incoming campus found items.'
          } 
        : item
    ));

    // 2. Check if any approved found item matches
    for (const found of foundItems) {
      const matchResult = checkItemsMatch(lostItem, found);
      if (matchResult) {
        triggerMatchPair(lostItem, found, matchResult);
        break;
      }
    }
  };

  // Helper to connect matched pair & Notify the user who reported the lost item
  const triggerMatchPair = (lostItem, foundItem, matchResult) => {
    // Dynamic similarity calculated from description comparison
    const descResult = calculateDualDescriptionScore(
      lostItem.description, 
      foundItem.description, 
      lostItem.itemName, 
      foundItem.itemName, 
      `${lostItem.id}_${foundItem.id}`
    );
    const similarity = matchResult?.similarityPercentage || descResult.percentage;

    // 1. Update Lost Item in state
    setLostItems(prev => prev.map(item => 
      item.id === lostItem.id ? { 
        ...item, 
        matchPercentage: similarity,
        status: `AI Matched (${similarity}%) with ${foundItem.id}`,
        matchedWithFoundId: foundItem.id,
        solutionNote: `AI Similarity Matched (${similarity}%) with Found Item (${foundItem.id}) at ${foundItem.location}. Awaiting Admin Re-Verification & Submit.`
      } : item
    ));

    // 2. Update Found Item in state
    setFoundItems(prev => prev.map(item => 
      item.id === foundItem.id ? { 
        ...item, 
        matchPercentage: similarity,
        status: `AI Matched (${similarity}%) with ${lostItem.id}`,
        matchedWithLostId: lostItem.id,
        solutionNote: `AI Matched (${similarity}%) with Lost Report (${lostItem.id}). Stored in campus locker awaiting Admin Re-Verification & Submit.`
      } : item
    ));

    // 3. Create structured AI match record and add to aiMatches list
    const newAiMatch = {
      matchId: `AIM-${Math.floor(900 + Math.random() * 99)}`,
      lostItem: {
        id: lostItem.id,
        name: lostItem.itemName,
        category: lostItem.category,
        description: lostItem.description || '',
        location: lostItem.location,
        date: lostItem.date,
        reportedBy: `${lostItem.reportedBy || 'Student'} (${lostItem.reportedByUsn || lostItem.usn || 'N/A'})`,
        imageUrl: lostItem.imageUrl
      },
      foundItem: {
        id: foundItem.id,
        name: foundItem.itemName,
        category: foundItem.category,
        description: foundItem.description || '',
        location: foundItem.location,
        date: foundItem.date,
        foundBy: `${foundItem.foundBy || 'Student'} (${foundItem.foundByUsn || foundItem.usn || 'N/A'})`,
        imageUrl: foundItem.imageUrl
      },
      similarityPercentage: similarity,
      status: 'AI Match Detected - Awaiting Admin Re-Verification',
      confidenceLevel: similarity >= 85 ? 'High' : 'Medium',
      solved: false,
      adminApproved: false,
      breakdown: matchResult.breakdown || {
        itemTypeMatch: '100% (Identical Object Type)',
        visualSimilarity: `${similarity}%`,
        locationProximity: '94% (Same Campus Zone)',
        textKeywordMatch: `${descResult.percentage}% (${descResult.sharedWords.slice(0, 4).join(', ') || 'Keywords Matched'})`
      },
      recommendedAction: 'Admin Re-Verification & Mark as Submit'
    };

    setAiMatches(prev => {
      if (prev.some(m => (m.lostItem?.id === lostItem.id && m.foundItem?.id === foundItem.id) || (m.lostItem?.id === foundItem.id && m.foundItem?.id === lostItem.id))) {
        return prev;
      }
      return [newAiMatch, ...prev];
    });

    // 4. Create and dispatch notification specifically to the student who reported the LOST item!
    const lostReporterUsn = lostItem.reportedByUsn || lostItem.usn;
    if (lostReporterUsn) {
      const lostReporterNotification = {
        id: `NOTIF-${Math.floor(1000 + Math.random() * 9000)}`,
        usn: lostReporterUsn,
        title: '🎉 Your Lost Item Was Found & Approved!',
        headline: `Match Found for "${lostItem.itemName}"!`,
        message: `Your lost item was turned in at "${foundItem.location}" and approved by Campus Admin (${similarity}% Similarity). Please submit your claim!`,
        date: new Date().toISOString().split('T')[0],
        displayed: false
      };

      setNotifications(prev => [lostReporterNotification, ...prev]);

      // If that student is currently logged in, pop up immediately!
      if (currentUser && currentUser.usn && currentUser.usn.toUpperCase() === lostReporterUsn.toUpperCase()) {
        setActiveToastNotification(lostReporterNotification);
      }
    }
  };

  const handleUpdateClaimStatus = (claimId, newStatus) => {
    const targetClaim = claims.find(c => c.claimId === claimId);

    setClaims(prev => prev.map(c => 
      c.claimId === claimId ? { 
        ...c, 
        status: newStatus,
        solutionNote: newStatus.includes("Approved") 
          ? 'Claim approved by Admin. Asset physically handed over.' 
          : 'Claim rejected due to mismatched ownership proof.'
      } : c
    ));

    // When claim is approved as "Approved & Handed Over", the case is solved and retrieved!
    // The lost item is removed from the active Home page advertisement board.
    if (newStatus.includes("Approved") && targetClaim) {
      // Find matching items
      const targetLost = lostItems.find(lost => {
        const matchesName = targetClaim.itemDetails && targetClaim.itemDetails.toLowerCase().includes(lost.itemName.toLowerCase());
        const matchesId = targetClaim.itemDetails && targetClaim.itemDetails.includes(lost.id);
        const matchesOwner = targetClaim.usn && lost.reportedByUsn && targetClaim.usn.toUpperCase() === lost.reportedByUsn.toUpperCase();
        return matchesId || (matchesName && matchesOwner) || matchesName;
      });

      const targetFound = foundItems.find(found => {
        const matchesName = targetClaim.itemDetails && targetClaim.itemDetails.toLowerCase().includes(found.itemName.toLowerCase());
        const matchesId = targetClaim.itemDetails && targetClaim.itemDetails.includes(found.id);
        return matchesId || matchesName;
      });

      // Calculate description similarity percentage between lost & found / proof descriptions
      const descAnalysis = calculateDualDescriptionScore(
        targetLost?.description || targetClaim.itemDetails || '',
        targetFound?.description || targetClaim.proofDescription || '',
        targetLost?.itemName || 'Lost Asset',
        targetFound?.itemName || 'Found Asset',
        targetClaim.claimId
      );
      const similarityScore = descAnalysis.percentage;

      setLostItems(prev => prev.map(lost => {
        const matchesName = targetClaim.itemDetails && targetClaim.itemDetails.toLowerCase().includes(lost.itemName.toLowerCase());
        const matchesId = targetClaim.itemDetails && targetClaim.itemDetails.includes(lost.id);
        const matchesOwner = targetClaim.usn && lost.reportedByUsn && targetClaim.usn.toUpperCase() === lost.reportedByUsn.toUpperCase();
        if (matchesId || (matchesName && matchesOwner) || matchesName) {
          return {
            ...lost,
            solved: true,
            matchPercentage: similarityScore,
            status: 'Case Solved & Retrieved',
            solutionNote: `Asset claimed and retrieved by verified owner (${targetClaim.studentName} - ${targetClaim.usn}). Case solved.`
          };
        }
        return lost;
      }));

      setFoundItems(prev => prev.map(found => {
        const matchesName = targetClaim.itemDetails && targetClaim.itemDetails.toLowerCase().includes(found.itemName.toLowerCase());
        const matchesId = targetClaim.itemDetails && targetClaim.itemDetails.includes(found.id);
        if (matchesId || matchesName) {
          return {
            ...found,
            solved: true,
            matchPercentage: similarityScore,
            status: 'Case Solved & Handed Over',
            solutionNote: `Item retrieved and handed over to verified owner. Case closed.`
          };
        }
        return found;
      }));

      // Update AI Matches to mark this case as Approved & Solved (or create solved match if none exists)
      setAiMatches(prev => {
        let matchUpdated = false;
        const claimText = (targetClaim.itemDetails || '').toLowerCase();
        
        const updated = prev.map(match => {
          const lostName = (match.lostItem?.name || '').toLowerCase();
          const foundName = (match.foundItem?.name || '').toLowerCase();
          const lostId = match.lostItem?.id || '';
          const foundId = match.foundItem?.id || '';

          const isTargetMatch = 
            claimText.includes(lostName) || 
            claimText.includes(foundName) || 
            claimText.includes(lostId) || 
            claimText.includes(foundId);

          if (isTargetMatch) {
            matchUpdated = true;
            return {
              ...match,
              status: 'Case Approved & Solved',
              solved: true,
              adminApproved: true,
              similarityPercentage: match.similarityPercentage || similarityScore,
              solvedDate: new Date().toISOString().split('T')[0],
              resolvedOwner: targetClaim.studentName,
              resolvedUsn: targetClaim.usn
            };
          }
          return match;
        });

        // If not already in aiMatches, create a new solved match entry so all users see it!
        if (!matchUpdated && (targetLost || targetFound)) {
          const newSolvedMatch = {
            matchId: `AIM-${Math.floor(900 + Math.random() * 99)}`,
            lostItem: {
              id: targetLost?.id || `LOST-${targetClaim.claimId}`,
              name: targetLost?.itemName || targetClaim.itemDetails,
              category: targetLost?.category || 'General',
              description: targetLost?.description || targetClaim.itemDetails,
              location: targetLost?.location || 'Campus Center',
              date: targetLost?.date || new Date().toISOString().split('T')[0],
              reportedBy: `${targetClaim.studentName} (${targetClaim.usn})`,
              imageUrl: targetLost?.imageUrl || null
            },
            foundItem: {
              id: targetFound?.id || `FOUND-${targetClaim.claimId}`,
              name: targetFound?.itemName || targetClaim.itemDetails,
              category: targetFound?.category || 'General',
              description: targetFound?.description || targetClaim.proofDescription || '',
              location: targetFound?.location || 'Campus Center',
              date: targetFound?.date || new Date().toISOString().split('T')[0],
              foundBy: targetFound?.foundBy || 'Campus Security Desk',
              imageUrl: targetFound?.imageUrl || null
            },
            similarityPercentage: similarityScore,
            status: 'Case Approved & Solved',
            solved: true,
            adminApproved: true,
            solvedDate: new Date().toISOString().split('T')[0],
            resolvedOwner: targetClaim.studentName,
            resolvedUsn: targetClaim.usn,
            breakdown: {
              itemTypeMatch: '100% (Asset Verified)',
              visualSimilarity: `${similarityScore}%`,
              locationProximity: '95% (Campus Zone)',
              textKeywordMatch: `${descAnalysis.percentage}% (${descAnalysis.sharedWords.slice(0, 4).join(', ') || 'Description Verified'})`
            }
          };
          return [newSolvedMatch, ...updated];
        }

        return updated;
      });
    }
  };


  const handleUpdateSolutionNote = (itemId, newSolutionNote) => {
    setLostItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, solutionNote: newSolutionNote } : item
    ));

    setFoundItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, solutionNote: newSolutionNote } : item
    ));

    setClaims(prev => prev.map(claim => 
      claim.claimId === itemId ? { ...claim, solutionNote: newSolutionNote } : claim
    ));
  };

  return (
    <Router>
      <div className="app-container">
        <Navbar currentUser={currentUser} onLogout={handleLogout} />

        <div className="main-content">
          <Routes>
            {/* Direct landing root route */}
            <Route 
              path="/" 
              element={<Navigate to={currentUser ? (currentUser.role === 'admin' ? '/admin' : '/dashboard') : '/login'} replace />} 
            />
            
            {/* Public / Information Routes */}
            <Route 
              path="/home" 
              element={<Home currentUser={currentUser} lostItems={lostItems} foundItems={foundItems} aiMatches={aiMatches} />} 
            />
            <Route 
              path="/login" 
              element={
                currentUser ? (
                  <Navigate to={currentUser.role === 'admin' ? '/admin' : '/dashboard'} replace />
                ) : (
                  <Login onLogin={handleLogin} registeredUsers={registeredUsers} />
                )
              } 
            />
            <Route 
              path="/register" 
              element={
                currentUser ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Register onRegister={handleRegister} registeredUsers={registeredUsers} />
                )
              } 
            />
            <Route path="/about" element={<About />} />

            {/* Student Protected Routes */}
            <Route 
              path="/dashboard" 
              element={
                currentUser ? (
                  <StudentDashboard 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    lostItems={lostItems} 
                    foundItems={foundItems} 
                    userRewards={userRewards}
                    onTriggerMatchAlert={setActiveMatchAlert}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />

            {/* Separate My Activities Menu */}
            <Route 
              path="/my-activities" 
              element={
                currentUser ? (
                  <MyActivities 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    lostItems={lostItems} 
                    foundItems={foundItems} 
                    claims={claims} 
                    userRewards={userRewards} 
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />
            <Route 
              path="/my-reports" 
              element={<Navigate to="/my-activities" replace />} 
            />

            <Route 
              path="/report-lost" 
              element={
                currentUser ? (
                  <ReportLost 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    onAddLostItem={handleAddLostItem} 
                    foundItems={foundItems} 
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />

            <Route 
              path="/report-found" 
              element={
                currentUser ? (
                  <ReportFound 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    onAddFoundItem={handleAddFoundItem} 
                    lostItems={lostItems} 
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />

            <Route 
              path="/ai-match" 
              element={
                <AIMatch 
                  currentUser={currentUser} 
                  onLogout={handleLogout} 
                  aiMatches={aiMatches} 
                  onVerifyMatch={handleVerifyMatch}
                  onRejectMatch={handleRejectMatch}
                  onApproveAndReward={handleApproveAndReward}
                  onMarkItemSolved={handleMarkItemSolved} 
                />
              } 
            />
            
            <Route 
              path="/claim-verification" 
              element={
                currentUser ? (
                  <ClaimVerification 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    onAddClaim={handleAddClaim} 
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />

            {/* Admin Audit Dashboard */}
            <Route 
              path="/admin" 
              element={
                currentUser ? (
                  <AdminDashboard 
                    currentUser={currentUser} 
                    onLogout={handleLogout} 
                    lostItems={lostItems} 
                    foundItems={foundItems} 
                    claims={claims} 
                    registeredUsers={registeredUsers}
                    userRewards={userRewards}
                    aiMatches={aiMatches}
                    unmatchedReports={unmatchedReports}
                    onApproveFoundItem={handleApproveFoundItem}
                    onApproveLostItem={handleApproveLostItem}
                    onUpdateClaimStatus={handleUpdateClaimStatus}
                    onUpdateSolutionNote={handleUpdateSolutionNote}
                    onVerifyMatch={handleVerifyMatch}
                    onRejectMatch={handleRejectMatch}
                    onRequestMoreInfo={handleRequestMoreInfo}
                    onApproveAndReward={handleApproveAndReward}
                    onMarkItemSolved={handleMarkItemSolved}
                    onClearAllCases={handleClearAllCases}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              } 
            />
          </Routes>
        </div>

        {/* 1. AI Match Popup Notification Alert */}
        {activeMatchAlert && (
          <MatchNotificationPopup 
            match={activeMatchAlert} 
            onClose={() => setActiveMatchAlert(null)} 
          />
        )}

        {/* 2. Auto-Vanishing Notification Popup (Vanishes in 3 seconds) */}
        {activeToastNotification && (
          <AutoVanishingToast 
            notification={activeToastNotification} 
            onClose={() => setActiveToastNotification(null)}
            onOpenReward={(coupon) => setOpenedScratchCard(coupon)}
          />
        )}

        {/* 3. Scratch Card Modal */}
        {openedScratchCard && (
          <ScratchCardModal 
            coupon={openedScratchCard} 
            onClose={() => setOpenedScratchCard(null)} 
          />
        )}

        <Footer />
      </div>
    </Router>
  );
}
