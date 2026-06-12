import { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

const backgrounds = [
  "/Forest.jpeg",
  "/Snow.jpeg",
  "/Ancient.jpeg",
];

// 🧠 GAME OVER TEXT
const gameOverMessages = {
  easy: ["😇 Nice try!", "🙂 Keep going!", "👍 Not bad!"],
  hard: ["😏 Slow reflex!", "😂 Try harder!", "⚡ NPC mode!"],
  savage: ["💀 Potato reflex!", "🔥 Uninstall game!", "🪦 Too slow!"],
};

export default function App() {
  // 🎮 GAME STATE
  const [bg, setBg] = useState(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const [signal, setSignal] = useState(null);
  const [message, setMessage] = useState("Select Background to Start");

  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const [reactionTimes, setReactionTimes] = useState([]);
  const [combo, setCombo] = useState(0);
  const [bestReaction, setBestReaction] = useState(null);

  const [trashMode, setTrashMode] = useState("easy");

  const [musicOn, setMusicOn] = useState(true);
  const [selectedMusic, setSelectedMusic] = useState("/music.mp3");

  // ⚡ NEW DOPAMINE FEATURES
  const [multiplier, setMultiplier] = useState(1);
  const [screenFlash, setScreenFlash] = useState(false);

  // 🎯 REFS
  const startTimeRef = useRef(0);
  const signalTimeout = useRef(null);
  const resetTimeout = useRef(null);

  const musicRef = useRef(null);
  const clickSoundRef = useRef(null);
  const failSoundRef = useRef(null);

  const maxRounds = 30;

  // 🧹 CLEAR TIMERS
  const clearTimers = () => {
    clearTimeout(signalTimeout.current);
    clearTimeout(resetTimeout.current);
  };

  // ⚡ SPEED SYSTEM (AFTER 10 = FASTER)
  const getSpeed = (r) => {
    if (r < 10) return { min: 900, max: 1500 };
    if (r < 20) return { min: 500, max: 1000 };

    return {
      min: Math.max(180, 700 - (r - 20) * 20),
      max: Math.max(350, 1100 - (r - 20) * 30),
    };
  };

  // 🎮 MODE SYSTEM
  const getMode = () => {
    switch (trashMode) {
      case "easy":
        return { fakeChance: 0.2, score: 1 };
      case "hard":
        return { fakeChance: 0.35, score: 2 };
      case "savage":
        return { fakeChance: 0.5, score: 3 };
      default:
        return { fakeChance: 0.3, score: 1 };
    }
  };

  // 🎮 START GAME
  const startGame = (image) => {
    clearTimers();

    setBg(image);
    setGameStarted(true);
    setGameOver(false);

    setScore(0);
    setRound(0);
    setReactionTimes([]);
    setCombo(0);
    setBestReaction(null);
    setMultiplier(1);

    setSignal(null);
    setMessage("Get Ready...");
    setTimeout(() => nextSignal(0), 700);
  };

  // 🏁 GAME OVER
  const endGame = () => {
    clearTimers();
    setGameStarted(false);
    setGameOver(true);
    setSignal(null);
  };

  // 🎯 GAME LOOP
  const nextSignal = useCallback((currentRound) => {
    clearTimers();

    if (currentRound >= maxRounds) {
      endGame();
      return;
    }

    const speed = getSpeed(currentRound);
    const mode = getMode();

    const delay =
      Math.random() * (speed.max - speed.min) + speed.min;

    signalTimeout.current = setTimeout(() => {
      const isGood = Math.random() > mode.fakeChance;

      setSignal(isGood ? "good" : "fake");
      setMessage(isGood ? "CLICK!" : "DON'T CLICK!");

      startTimeRef.current = Date.now();

      resetTimeout.current = setTimeout(() => {
        setSignal(null);
        setMessage("...");

        setRound((r) => r + 1);

        setTimeout(() => nextSignal(currentRound + 1), 200);
      }, 800);
    }, delay);
  }, []);

  // 🎯 CLICK HANDLER (DOPAMINE SYSTEM)
  const handleClick = () => {
    if (!signal) return;

    const reaction = Date.now() - startTimeRef.current;

    if (signal === "good") {
      const perfect = reaction < 250;

      const base = getMode().score;
      const bonus = perfect ? 5 : 0;

      const gain = (base + bonus) * multiplier;

      setScore((s) => s + gain);

      setMultiplier((m) => Math.min(m + 0.25, 5));
      setCombo((c) => c + 1);

      setReactionTimes((p) => [...p, reaction]);

      if (bestReaction === null || reaction < bestReaction) {
        setBestReaction(reaction);
      }

      // ⚡ SCREEN FLASH
      setScreenFlash(true);
      setTimeout(() => setScreenFlash(false), 80);

      clickSoundRef.current?.play().catch(() => {});
    } else {
      setScore((s) => Math.max(0, s - 1));
      setCombo(0);
      setMultiplier(1);

      failSoundRef.current?.play().catch(() => {});
    }

    setSignal(null);
    setMessage("...");
  };

  // 🎵 MUSIC SYSTEM
  useEffect(() => {
    const audio = musicRef.current;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;

    if (musicOn) {
      audio.play().catch(() => {});
    }
  }, [selectedMusic, musicOn]);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const avgReaction =
    reactionTimes.length > 0
      ? Math.round(
          reactionTimes.reduce((a, b) => a + b, 0) /
            reactionTimes.length
        )
      : 0;

  const getRandomGameOverMessage = () => {
    const list = gameOverMessages[trashMode];
    return list[Math.floor(Math.random() * list.length)];
  };

  return (
    <div
      className={`game-container ${screenFlash ? "flash" : ""}`}
      style={{ backgroundImage: bg ? `url(${bg})` : "none" }}
    >
      {/* AUDIO */}
      <audio ref={musicRef} src={selectedMusic} loop />
      <audio ref={clickSoundRef} src="/click.mp3" />
      <audio ref={failSoundRef} src="/fail.mp3" />

      {/* MENU */}
      {!gameStarted && !gameOver && (
        <div className="menu">
          <h1>⚡ Focus Rush</h1>
          <p>{message}</p>

          <h3>Mode: {trashMode.toUpperCase()}</h3>

          <div className="bg-grid">
            {backgrounds.map((img, i) => (
              <div
                key={i}
                className="bg-card"
                style={{ backgroundImage: `url(${img})` }}
                onClick={() => startGame(img)}
              />
            ))}
          </div>

          <div>
            <button onClick={() => setTrashMode("easy")}>Easy</button>
            <button onClick={() => setTrashMode("hard")}>Hard</button>
            <button onClick={() => setTrashMode("savage")}>Savage</button>
          </div>

          <div>
            <button onClick={() => setSelectedMusic("/music.mp3")}>
              Track 1
            </button>
            <button onClick={() => setSelectedMusic("/music2.mp3")}>
              Track 2
            </button>

            <button onClick={() => setMusicOn(!musicOn)}>
              {musicOn ? "Music On" : "Music Off"}
            </button>
          </div>
        </div>
      )}

      {/* GAME */}
      {gameStarted && (
        <div className="game">
          <h2>{message}</h2>

          <div
            className={`circle ${
              signal === "good"
                ? "good"
                : signal === "fake"
                ? "fake"
                : ""
            }`}
            onClick={handleClick}
          />

          <div className="hud">
            <p>Score: {score}</p>
            <p>Round: {round}/{maxRounds}</p>
            <p>Combo: {combo}</p>
            <p>Multiplier: x{multiplier.toFixed(2)}</p>
            <p>Avg: {avgReaction} ms</p>
            <p>Best: {bestReaction || "--"} ms</p>
          </div>
        </div>
      )}

      {/* GAME OVER */}
      {gameOver && (
        <div className="menu">
          <h1>🏁 Game Over</h1>

          <h2>{getRandomGameOverMessage()}</h2>

          <p>Score: {score}</p>
          <p>Avg Reaction: {avgReaction} ms</p>
          <p>Best Reaction: {bestReaction || "--"} ms</p>

          <button
            onClick={() => {
              setGameOver(false);
              setMessage("Select Background to Start");
            }}
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}