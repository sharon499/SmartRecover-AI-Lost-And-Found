import React, { useState, useEffect, useRef } from 'react';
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
import { extractImageSignatureFromUrl, IMAGE_SIG_VERSION } from './utils/imageMatcher';
import { 
  evaluateAndSyncMatches, 
  verifyMatch, 
  rejectMatch, 
  requestMoreInfo, 
  approveAndRewardCase, 
  getPublicSolvedCases,
  CASE_STATUS 
} from './services/caseService';
import {
  DB_STORES,
  getAllRecords,
  replaceStoreRecords,
  appendAuditEntry,
  clearCaseStores,
  getDatabaseStats,
  exportDatabaseSnapshot,
  importDatabaseSnapshot
} from './services/database';

export default function App() {
  const [registeredUsers, setRegisteredUsers] = useState(() => getInitialUsers());
  const [currentUser, setCurrentUser] = useState(() => getInitialUser());
  const [lostItems, setLostItems] = useState(() => getInitialLostItems());
  const [foundItems, setFoundItems] = useState(() => getInitialFoundItems());
  const [claims, setClaims] = useState(() => getInitialClaims());
  const [userRewards, setUserRewards] = useState(() => getInitialRewards());
  const [aiMatches, setAiMatches] = useState(() => {
    const rawMatches = getInitialAiMatches();
    const initialLost = getInitialLostItems();
    const initialFound = getInitialFoundItems();
    const lostById = new Map(initialLost.map((i) => [i.id, i]));
    const foundById = new Map(initialFound.map((i) => [i.id, i]));
    return rawMatches.map((m) => ({
      ...m,
      lostItem: lostById.get(m.lostReportId || m.lostItem?.id) || m.lostItem,
      foundItem: foundById.get(m.foundReportId || m.foundItem?.id) || m.foundItem
    }));
  });
  const [notifications, setNotifications] = useState(() => getInitialNotifications());
  const [rejectedPairs, setRejectedPairs] = useState(() => getInitialRejectedPairs());
  const [unmatchedReports, setUnmatchedReports] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [dbStats, setDbStats] = useState({ engine: 'IndexedDB (Free Built-In Database)', dbName: 'SmartRecoverDB v1', connected: false, counts: {} });
  const dbReadyRef = useRef(false);

  // Active popups
  const [activeMatchAlert, setActiveMatchAlert] = useState(null);
  const [activeToastNotification, setActiveToastNotification] = useState(null);
  const [openedScratchCard, setOpenedScratchCard] = useState(null);
  const shownMatchAlertsRef = useRef(new Set());

  // Hydrate full records & audit history from IndexedDB on initial mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [
          dbUsers,
          dbLost,
          dbFound,
          dbMatches,
          dbClaims,
          dbRewards,
          dbNotifs,
          dbRejected,
          dbAudit
        ] = await Promise.all([
          getAllRecords(DB_STORES.USERS),
          getAllRecords(DB_STORES.LOST_ITEMS),
          getAllRecords(DB_STORES.FOUND_ITEMS),
          getAllRecords(DB_STORES.AI_MATCHES),
          getAllRecords(DB_STORES.CLAIMS),
          getAllRecords(DB_STORES.REWARDS),
          getAllRecords(DB_STORES.NOTIFICATIONS),
          getAllRecords(DB_STORES.REJECTED_PAIRS),
          getAllRecords(DB_STORES.AUDIT_LOG)
        ]);

        if (cancelled) return;

        // If IndexedDB is available and has records, prefer it (larger capacity & full history)
        const hasDbData =
          (dbUsers && dbUsers.length > 0) ||
          (dbLost && dbLost.length > 0) ||
          (dbFound && dbFound.length > 0) ||
          (dbMatches && dbMatches.length > 0) ||
          (dbAudit && dbAudit.length > 0);

        if (hasDbData) {
          if (dbUsers && dbUsers.length > 0) setRegisteredUsers(dbUsers);
          if (dbLost && dbLost.length > 0) setLostItems(dbLost);
          if (dbFound && dbFound.length > 0) setFoundItems(dbFound);
          if (dbClaims && dbClaims.length > 0) setClaims(dbClaims);
          if (dbRewards && dbRewards.length > 0) setUserRewards(dbRewards);
          if (dbNotifs && dbNotifs.length > 0) setNotifications(dbNotifs);
          if (dbRejected && dbRejected.length > 0) {
            setRejectedPairs(dbRejected.map((r) => (typeof r === 'string' ? r : r.pairKey)).filter(Boolean));
          }
          if (dbMatches && dbMatches.length > 0) {
            const lostById = new Map((dbLost || []).map((i) => [i.id, i]));
            const foundById = new Map((dbFound || []).map((i) => [i.id, i]));
            setAiMatches(
              dbMatches.map((m) => ({
                ...m,
                lostItem: lostById.get(m.lostReportId || m.lostItem?.id) || m.lostItem,
                foundItem: foundById.get(m.foundReportId || m.foundItem?.id) || m.foundItem
              }))
            );
          }
          if (dbAudit && dbAudit.length > 0) {
            const sorted = [...dbAudit].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            setAuditLog(sorted);
          }
        } else {
          // First-time IndexedDB initialization: seed from current state (e.g. initial users / migrated localStorage)
          await Promise.all([
            replaceStoreRecords(DB_STORES.USERS, registeredUsers),
            replaceStoreRecords(DB_STORES.LOST_ITEMS, lostItems),
            replaceStoreRecords(DB_STORES.FOUND_ITEMS, foundItems),
            replaceStoreRecords(DB_STORES.AI_MATCHES, aiMatches),
            replaceStoreRecords(DB_STORES.CLAIMS, claims),
            replaceStoreRecords(DB_STORES.REWARDS, userRewards),
            replaceStoreRecords(DB_STORES.NOTIFICATIONS, notifications),
            replaceStoreRecords(DB_STORES.REJECTED_PAIRS, rejectedPairs)
          ]);
        }

        const stats = await getDatabaseStats();
        if (!cancelled) setDbStats(stats);
      } finally {
        dbReadyRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync all state to localStorage (fast fallback) AND IndexedDB (primary free database)
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.USERS, registeredUsers);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.USERS, registeredUsers);
  }, [registeredUsers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.LOST_ITEMS, lostItems);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.LOST_ITEMS, lostItems);
  }, [lostItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.FOUND_ITEMS, foundItems);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.FOUND_ITEMS, foundItems);
  }, [foundItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CLAIMS, claims);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.CLAIMS, claims);
  }, [claims]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REWARDS, userRewards);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.REWARDS, userRewards);
  }, [userRewards]);

  useEffect(() => {
    // Strip duplicated base64 imageUrl and imageSignature from aiMatches before saving to localStorage
    // to prevent QuotaExceededError; IndexedDB stores the full structured match records!
    const compactMatches = aiMatches.map((m) => ({
      ...m,
      lostItem: m.lostItem
        ? { ...m.lostItem, imageUrl: m.lostItem.imageUrl?.startsWith('data:') ? null : m.lostItem.imageUrl, imageSignature: undefined }
        : m.lostItem,
      foundItem: m.foundItem
        ? { ...m.foundItem, imageUrl: m.foundItem.imageUrl?.startsWith('data:') ? null : m.foundItem.imageUrl, imageSignature: undefined }
        : m.foundItem
    }));
    saveToStorage(STORAGE_KEYS.AI_MATCHES, compactMatches);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.AI_MATCHES, aiMatches);
  }, [aiMatches]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CURRENT_USER, currentUser);
  }, [currentUser]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PENDING_NOTIFICATIONS, notifications);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.NOTIFICATIONS, notifications);
  }, [notifications]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.REJECTED_PAIRS, rejectedPairs);
    if (dbReadyRef.current) replaceStoreRecords(DB_STORES.REJECTED_PAIRS, rejectedPairs);
  }, [rejectedPairs]);

  // Refresh live DB row counts whenever any table changes
  useEffect(() => {
    if (!dbReadyRef.current) return;
    getDatabaseStats().then((stats) => setDbStats(stats));
  }, [registeredUsers.length, lostItems.length, foundItems.length, aiMatches.length, claims.length, userRewards.length, auditLog.length]);

  const logAuditEvent = async (action, targetId, details, actorOverride = null) => {
    const actor = actorOverride || currentUser?.name || 'System';
    const actorRole = currentUser?.role || 'system';
    const entry = await appendAuditEntry({ action, actor, actorRole, targetId, details });
    setAuditLog((prev) => [entry, ...prev]);
  };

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

  // Show a match popup when the app is opened or a user logs in if any of their items are matched
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student' || !currentUser.usn) {
      return;
    }

    const currentUsn = currentUser.usn.toUpperCase();
    const userMatches = aiMatches
      .filter((m) => m && m.status !== CASE_STATUS.REJECTED)
      .map((m) => {
        const lostUsn = (m.lostItem?.reportedByUsn || m.lostItem?.usn || '').toUpperCase();
        const foundUsn = (m.foundItem?.foundByUsn || m.foundItem?.usn || '').toUpperCase();
        if (lostUsn && lostUsn === currentUsn) {
          return { ...m, userRole: 'lost' };
        }
        if (foundUsn && foundUsn === currentUsn) {
          return { ...m, userRole: 'found' };
        }
        return null;
      })
      .filter(Boolean);

    if (userMatches.length === 0) return;

    const unseenMatches = userMatches.filter(
      (m) => !shownMatchAlertsRef.current.has(`${currentUsn}_${m.matchId}_${m.status || ''}`)
    );

    if (unseenMatches.length > 0 && !activeMatchAlert) {
      // Pick the highest-confidence unseen match
      const topMatch = [...unseenMatches].sort(
        (a, b) => (b.confidenceScore ?? b.similarityPercentage ?? 0) - (a.confidenceScore ?? a.similarityPercentage ?? 0)
      )[0];

      // Mark all currently unseen matches for this session so dismissing doesn't loop
      for (const m of unseenMatches) {
        shownMatchAlertsRef.current.add(`${currentUsn}_${m.matchId}_${m.status || ''}`);
      }

      setActiveMatchAlert({
        ...topMatch,
        extraMatchCount: Math.max(0, userMatches.length - 1)
      });
    }
  }, [currentUser, aiMatches, activeMatchAlert]);

  const handleLogin = (user) => {
    shownMatchAlertsRef.current.clear();
    setActiveMatchAlert(null);
    setActiveToastNotification(null);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    shownMatchAlertsRef.current.clear();
    setActiveMatchAlert(null);
    setActiveToastNotification(null);
    setCurrentUser(null);
  };

  const handleRegister = (newUser) => {
    setRegisteredUsers(prev => [newUser, ...prev]);
    setCurrentUser(newUser);
    logAuditEvent('USER_REGISTERED', newUser.usn || newUser.id, `New student registered: ${newUser.name} (${newUser.usn})`, newUser.name);
  };

  const handleAddLostItem = (newItem) => {
    setLostItems(prev => [newItem, ...prev]);
    logAuditEvent('LOST_REPORT_SUBMITTED', newItem.id, `Lost report "${newItem.itemName}" at ${newItem.location} by ${newItem.reportedBy} (${newItem.reportedByUsn})`);
  };

  const handleAddFoundItem = (newItem) => {
    setFoundItems(prev => [newItem, ...prev]);
    logAuditEvent('FOUND_REPORT_SUBMITTED', newItem.id, `Found report "${newItem.itemName}" at ${newItem.location} by ${newItem.foundBy} (${newItem.foundByUsn})`);
  };

  const handleAddClaim = (newClaim) => {
    setClaims(prev => [newClaim, ...prev]);
    logAuditEvent('CLAIM_SUBMITTED', newClaim.claimId, `Ownership claim for "${newClaim.itemDetails}" submitted by ${newClaim.studentName} (${newClaim.usn})`);
  };

  const handleClearAllCases = async () => {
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
    shownMatchAlertsRef.current.clear();
    clearAllCasesFromStorage();
    saveToStorage(STORAGE_KEYS.REJECTED_PAIRS, []);
    await clearCaseStores();
    await logAuditEvent('ALL_CASES_CLEARED', 'SYSTEM', 'Administrator cleared all active and solved case records (user accounts & audit log retained).');
  };

  const handleExportDatabaseBackup = async () => {
    const snapshot = await exportDatabaseSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartrecover-db-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    await logAuditEvent('DATABASE_BACKUP_EXPORTED', 'SmartRecoverDB', 'Full database JSON backup downloaded by administrator.');
  };

  const handleImportDatabaseBackup = async (file) => {
    if (!file) return;
    const text = await file.text();
    const parsed = JSON.parse(text);
    const tables = await importDatabaseSnapshot(parsed);
    if (Array.isArray(tables.users) && tables.users.length > 0) setRegisteredUsers(tables.users);
    if (Array.isArray(tables.lost_items)) setLostItems(tables.lost_items);
    if (Array.isArray(tables.found_items)) setFoundItems(tables.found_items);
    if (Array.isArray(tables.claims)) setClaims(tables.claims);
    if (Array.isArray(tables.rewards)) setUserRewards(tables.rewards);
    if (Array.isArray(tables.notifications)) setNotifications(tables.notifications);
    if (Array.isArray(tables.rejected_pairs)) {
      setRejectedPairs(tables.rejected_pairs.map((r) => (typeof r === 'string' ? r : r.pairKey)).filter(Boolean));
    }
    if (Array.isArray(tables.ai_matches)) {
      const lostById = new Map((tables.lost_items || []).map((i) => [i.id, i]));
      const foundById = new Map((tables.found_items || []).map((i) => [i.id, i]));
      setAiMatches(
        tables.ai_matches.map((m) => ({
          ...m,
          lostItem: lostById.get(m.lostReportId || m.lostItem?.id) || m.lostItem,
          foundItem: foundById.get(m.foundReportId || m.foundItem?.id) || m.foundItem
        }))
      );
    }
    if (Array.isArray(tables.audit_log)) {
      setAuditLog([...tables.audit_log].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
    }
    await logAuditEvent('DATABASE_BACKUP_RESTORED', 'SmartRecoverDB', `Restored backup from ${file.name}`);
  };

  // Backfill real pixel-level image signatures for any existing stored reports
  // that have an imageUrl but no up-to-date signature (version === IMAGE_SIG_VERSION).
  useEffect(() => {
    let cancelled = false;
    const lostNeedingSig = lostItems.filter(
      (i) => i?.imageUrl && (!i.imageSignature || i.imageSignature.version !== IMAGE_SIG_VERSION)
    );
    const foundNeedingSig = foundItems.filter(
      (i) => i?.imageUrl && (!i.imageSignature || i.imageSignature.version !== IMAGE_SIG_VERSION)
    );
    if (lostNeedingSig.length === 0 && foundNeedingSig.length === 0) return;

    (async () => {
      if (lostNeedingSig.length > 0) {
        const updates = new Map();
        for (const item of lostNeedingSig) {
          const sig = await extractImageSignatureFromUrl(item.imageUrl);
          if (sig) updates.set(item.id, sig);
        }
        if (!cancelled && updates.size > 0) {
          setLostItems((prev) =>
            prev.map((item) => (updates.has(item.id) ? { ...item, imageSignature: updates.get(item.id) } : item))
          );
        }
      }
      if (foundNeedingSig.length > 0) {
        const updates = new Map();
        for (const item of foundNeedingSig) {
          const sig = await extractImageSignatureFromUrl(item.imageUrl);
          if (sig) updates.set(item.id, sig);
        }
        if (!cancelled && updates.size > 0) {
          setFoundItems((prev) =>
            prev.map((item) => (updates.has(item.id) ? { ...item, imageSignature: updates.get(item.id) } : item))
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lostItems, foundItems]);

  // Automatic AI Matching System: Runs automatically whenever new reports or image signatures update,
  // evaluates reports against all counterparts, enforces the strict image gate + 2-criteria rule,
  // ranks qualifying matches by exact confidence, and updates unmatched reports with 'Match Not Found'.
  useEffect(() => {
    const { qualifyingMatches, unmatchedReports: unmatched } = evaluateAndSyncMatches(
      lostItems,
      foundItems,
      aiMatches,
      rejectedPairs,
      userRewards
    );

    const matchesChanged = 
      qualifyingMatches.length !== aiMatches.length ||
      qualifyingMatches.some((qm, idx) => {
        const em = aiMatches[idx];
        return (
          !em ||
          qm.matchId !== em.matchId ||
          qm.status !== em.status ||
          Boolean(qm.solved) !== Boolean(em.solved) ||
          qm.confidenceScore !== em.confidenceScore ||
          qm.imageScore !== em.imageScore ||
          qm.descriptionScore !== em.descriptionScore ||
          qm.locationScore !== em.locationScore ||
          Boolean(qm.lostItem?.imageUrl) !== Boolean(em.lostItem?.imageUrl) ||
          Boolean(qm.foundItem?.imageUrl) !== Boolean(em.foundItem?.imageUrl)
        );
      });

    if (matchesChanged) {
      setAiMatches(qualifyingMatches);
    }
    setUnmatchedReports(unmatched);
  }, [lostItems, foundItems, rejectedPairs, userRewards]);

  // Stage 4: Admin Reverification Handlers
  const handleVerifyMatch = (matchId) => {
    const updated = verifyMatch(matchId, aiMatches, currentUser || { name: 'Campus Administrator' });
    setAiMatches(updated);
    logAuditEvent('MATCH_VERIFIED', matchId, 'Administrator verified side-by-side match evidence and moved case to Pending Approval.');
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
    logAuditEvent('MATCH_REJECTED', matchId, `Match rejected by Admin. Reason: ${reason}`);
  };

  const handleRequestMoreInfo = (matchId, inquiry) => {
    const updated = requestMoreInfo(matchId, inquiry, aiMatches, currentUser || { name: 'Campus Administrator' });
    setAiMatches(updated);
    logAuditEvent('MORE_INFO_REQUESTED', matchId, `Admin requested additional proof: "${inquiry}"`);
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
      logAuditEvent(
        'CASE_APPROVED_AND_SOLVED',
        matchId,
        `Case marked Solved. Reward voucher ${result.newReward?.code || 'issued'} awarded to ${result.newReward?.awardedToUsn || 'founder'}.`
      );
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
    // Automatic AI matching useEffect handles matching via evaluateAndSyncMatches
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
    // Automatic AI matching useEffect handles matching via evaluateAndSyncMatches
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
              element={<Navigate to={currentUser ? (currentUser.role === 'admin' ? '/admin' : '/home') : '/login'} replace />} 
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
                  <Navigate to={currentUser.role === 'admin' ? '/admin' : '/home'} replace />
                ) : (
                  <Login onLogin={handleLogin} registeredUsers={registeredUsers} />
                )
              } 
            />
            <Route 
              path="/register" 
              element={
                currentUser ? (
                  <Navigate to={currentUser.role === 'admin' ? '/admin' : '/home'} replace />
                ) : (
                  <Register onRegister={handleRegister} registeredUsers={registeredUsers} />
                )
              } 
            />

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
                    aiMatches={aiMatches}
                    registeredUsers={registeredUsers}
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
                    aiMatches={aiMatches}
                    registeredUsers={registeredUsers}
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
                  registeredUsers={registeredUsers}
                  userRewards={userRewards}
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
                    auditLog={auditLog}
                    dbStats={dbStats}
                    onExportBackup={handleExportDatabaseBackup}
                    onImportBackup={handleImportDatabaseBackup}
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
