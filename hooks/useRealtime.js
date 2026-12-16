"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export function useRealtime({
  userId = null,
  matchId = null,
  onMatchUpdate = null,
  onMarketUpdate = null,
  onWalletUpdate = null,
  onNotification = null,
  pollIntervalMs = 15000,
} = {}) {
  const [transport, setTransport] = useState("polling");
  const handlersRef = useRef({
    onMatchUpdate,
    onMarketUpdate,
    onWalletUpdate,
    onNotification,
  });

  useEffect(() => {
    handlersRef.current = {
      onMatchUpdate,
      onMarketUpdate,
      onWalletUpdate,
      onNotification,
    };
  }, [onMatchUpdate, onMarketUpdate, onWalletUpdate, onNotification]);

  useEffect(() => {
    let socket = null;
    let pollTimer = null;
    let mounted = true;

    const startPolling = () => {
      if (pollTimer) return;
      setTransport("polling");
      pollTimer = setInterval(async () => {
        try {
          const url = matchId
            ? `/api/live?matchId=${encodeURIComponent(matchId)}`
            : "/api/live";
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok || !mounted) return;
          const data = await res.json();
          if (matchId && data.match && handlersRef.current.onMatchUpdate) {
            handlersRef.current.onMatchUpdate(data.match);
          } else if (Array.isArray(data.matches) && handlersRef.current.onMatchUpdate) {
            handlersRef.current.onMatchUpdate({ bulkMatches: data.matches });
          }
          if (typeof data.userBalance === "number" && handlersRef.current.onWalletUpdate) {
            handlersRef.current.onWalletUpdate({ balance: data.userBalance });
          }
        } catch {
          // ignore transient offline errors
        }
      }, pollIntervalMs);
    };

    const initRealtime = async () => {
      // Check server transport capability cleanly so serverless deployments (Vercel)
      // never trigger 404 console errors trying to open /socket.io
      let socketSupported = false;
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (res.ok) {
          const info = await res.json();
          socketSupported = info?.realtime === "socket.io";
        }
      } catch {
        socketSupported = false;
      }

      if (!mounted) return;
      if (!socketSupported) {
        startPolling();
        return;
      }

      try {
        socket = io({
          path: "/socket.io",
          transports: ["websocket", "polling"],
          reconnectionAttempts: 3,
          timeout: 6000,
        });

        socket.on("connect", () => {
          if (!mounted) return;
          setTransport("socket.io");
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
          if (matchId) socket.emit("subscribe:match", matchId);
          if (userId) socket.emit("subscribe:user", userId);
        });

        socket.on("connect_error", () => {
          if (!mounted) return;
          startPolling();
        });

        socket.on("disconnect", () => {
          if (!mounted) return;
          startPolling();
        });

        socket.on("match:updated", (payload) => {
          if (handlersRef.current.onMatchUpdate) {
            handlersRef.current.onMatchUpdate(payload);
          }
        });

        socket.on("market:updated", (payload) => {
          if (handlersRef.current.onMarketUpdate) {
            handlersRef.current.onMarketUpdate(payload);
          }
        });

        socket.on("market:settled", (payload) => {
          if (handlersRef.current.onMarketUpdate) {
            handlersRef.current.onMarketUpdate(payload);
          }
        });

        socket.on("wallet:updated", (payload) => {
          if (handlersRef.current.onWalletUpdate) {
            handlersRef.current.onWalletUpdate(payload);
          }
        });

        socket.on("notification:new", (payload) => {
          if (handlersRef.current.onNotification) {
            handlersRef.current.onNotification(payload);
          }
        });
      } catch {
        startPolling();
      }
    };

    initRealtime();

    return () => {
      mounted = false;
      if (pollTimer) clearInterval(pollTimer);
      if (socket) {
        if (matchId) socket.emit("unsubscribe:match", matchId);
        socket.disconnect();
      }
    };
  }, [userId, matchId, pollIntervalMs]);

  return { transport };
}
