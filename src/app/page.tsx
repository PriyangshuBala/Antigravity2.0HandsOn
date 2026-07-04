'use client';

import React, { useState, useEffect } from 'react';
import MarioGame from '../components/MarioGame';
import { LEVELS } from '../game/levels';

interface GameStats {
  score: number;
  coins: number;
  lives: number;
  level: number;
}

interface Achievement {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  icon: string;
}

export default function Page() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    coins: 0,
    lives: 3,
    level: 1,
  });

  // Settings
  const [volume, setVolume] = useState(0.2);
  const [muted, setMuted] = useState(false);
  const [gameSpeed, setGameSpeed] = useState(1.0);
  const [playerSkin, setPlayerSkin] = useState<string>('classic');
  const [darkMode, setDarkMode] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // Achievements State
  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: 'first_coin', title: 'First Treasure', desc: 'Collect your very first golden coin.', unlocked: false, icon: '🪙' },
    { id: 'wealthy', title: 'Coin Collector', desc: 'Amass 10 or more coins.', unlocked: false, icon: '💰' },
    { id: 'score_1k', title: 'Points Accumulator', desc: 'Reach 1,000 points.', unlocked: false, icon: '⭐' },
    { id: 'score_5k', title: 'High Scorer', desc: 'Reach 5,000 points.', unlocked: false, icon: '🏆' },
    { id: 'level_3', title: 'Novice Jumper', desc: 'Reach Level 3 (Pipe Heights).', unlocked: false, icon: '🏃' },
    { id: 'level_8', title: 'Lava Survivor', desc: 'Reach Level 8 (Lava Keep).', unlocked: false, icon: '🔥' },
  ]);

  // Load High Score from localStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('mario_high_score');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Sync high score and track achievements
  useEffect(() => {
    if (stats.score > highScore) {
      setHighScore(stats.score);
      localStorage.setItem('mario_high_score', stats.score.toString());
    }

    // Achievement triggers
    setAchievements((prev) =>
      prev.map((ach) => {
        if (ach.unlocked) return ach;
        let shouldUnlock = false;
        if (ach.id === 'first_coin' && stats.coins > 0) shouldUnlock = true;
        if (ach.id === 'wealthy' && stats.coins >= 10) shouldUnlock = true;
        if (ach.id === 'score_1k' && stats.score >= 1000) shouldUnlock = true;
        if (ach.id === 'score_5k' && stats.score >= 5000) shouldUnlock = true;
        if (ach.id === 'level_3' && stats.level >= 3) shouldUnlock = true;
        if (ach.id === 'level_8' && stats.level >= 8) shouldUnlock = true;

        return shouldUnlock ? { ...ach, unlocked: true } : ach;
      })
    );
  }, [stats.score, stats.coins, stats.level, highScore]);

  const handleStatsChange = (newStats: GameStats) => {
    setStats(newStats);
  };

  const handleLevelSelect = (index: number) => {
    setLevelIndex(index);
  };

  const currentLevel = LEVELS[levelIndex];

  return (
    <div
      className={`min-h-screen transition-colors duration-300 font-sans p-4 md:p-8 flex flex-col items-center justify-start ${
        darkMode ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-slate-800'
      }`}
    >
      {/* HEADER SECTION */}
      <header className="w-full max-w-7xl flex flex-col md:flex-row justify-between items-center mb-6 pb-4 border-b border-zinc-800/50 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center font-black text-white text-2xl shadow-[0_4px_14px_rgba(220,38,38,0.4)]">
            M
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">MARIO RETRO ENGINE</h1>
            <p className="text-xs font-semibold text-zinc-500">Custom synthesized Web Audio & Canvas physics</p>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 border transition ${
              darkMode
                ? 'border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300'
                : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
            }`}
          >
            ⚙️ SETTINGS
          </button>
          
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2.5 rounded-lg border transition ${
              darkMode
                ? 'border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-yellow-400'
                : 'border-slate-200 bg-white hover:bg-slate-100 text-indigo-600'
            }`}
            title="Toggle theme mode"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* SETTINGS DRAWER */}
      {showSettings && (
        <div
          className={`w-full max-w-7xl p-6 rounded-2xl mb-6 border transition-all duration-300 backdrop-blur-md ${
            darkMode
              ? 'bg-zinc-900/80 border-zinc-800 shadow-2xl text-zinc-200'
              : 'bg-white border-slate-200 shadow-xl text-slate-800'
          }`}
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-extrabold text-sm uppercase tracking-wider">Engine Customizations</h3>
            <button
              onClick={() => setShowSettings(false)}
              className="text-xs font-bold text-red-500 hover:text-red-600"
            >
              CLOSE
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Volume Control */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold uppercase text-zinc-500">Audio Volume</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMuted(!muted)}
                  className={`p-2 rounded-lg border transition text-sm ${
                    darkMode ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700' : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {muted ? '🔇' : '🔊'}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    setMuted(false);
                  }}
                  className="w-full accent-red-500 cursor-pointer"
                />
                <span className="text-xs font-mono font-bold w-8 text-right">
                  {muted ? '0' : Math.round(volume * 100)}%
                </span>
              </div>
            </div>

            {/* Game Speed */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold uppercase text-zinc-500">Game Speed (Physics rate)</label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  value={gameSpeed}
                  onChange={(e) => setGameSpeed(parseFloat(e.target.value))}
                  className="w-full accent-red-500 cursor-pointer"
                />
                <span className="text-xs font-mono font-bold w-10 text-right">
                  {gameSpeed.toFixed(1)}x
                </span>
              </div>
            </div>

            {/* Player Skin Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold uppercase text-zinc-500">Mario Skin Variant</label>
              <div className="flex gap-2">
                {['classic', 'neon', 'fire'].map((skin) => (
                  <button
                    key={skin}
                    onClick={() => setPlayerSkin(skin)}
                    className={`flex-1 py-2 px-3 border rounded-lg text-xs font-bold capitalize transition ${
                      playerSkin === skin
                        ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/30'
                        : darkMode
                        ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300'
                        : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {skin}
                  </button>
                ))}
              </div>
            </div>

            {/* Info panel */}
            <div className="flex flex-col justify-center text-xs text-zinc-500 gap-1 border-l border-zinc-800 pl-6">
              <div>🎯 Dynamic Frame Rate Engine</div>
              <div>⚡ Canvas Double-Buffered Graphics</div>
              <div>🔈 Synth Oscillators: Sine, Saw, Triangle</div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT */}
      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* GAME PLAYER COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <MarioGame
            levelIndex={levelIndex}
            onStatsChange={handleStatsChange}
            onLevelSelect={handleLevelSelect}
            volume={volume}
            muted={muted}
            gameSpeed={gameSpeed}
            playerSkin={playerSkin}
          />

          {/* KEYBINDINGS PANEL */}
          <div
            className={`p-4 rounded-xl border ${
              darkMode ? 'bg-zinc-900/40 border-zinc-800/80 text-zinc-400' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Controls Map</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">◀</kbd>
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">◀ A</kbd>
                <span>Move Left</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">▶</kbd>
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">▶ D</kbd>
                <span>Move Right</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">Space</kbd>
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">▲ W</kbd>
                <span>Jump (Hold for height)</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2.5 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">Shift</kbd>
                <kbd className="px-2 py-1 bg-zinc-800 text-zinc-200 border border-zinc-700 rounded shadow font-mono text-[10px]">X</kbd>
                <span>Run / Shoot Fireball</span>
              </div>
            </div>
          </div>
        </div>

        {/* DASHBOARD COLUMN */}
        <div className="flex flex-col gap-6">
          {/* WORLD STATS CARD */}
          <div
            className={`p-6 rounded-2xl border flex flex-col gap-5 ${
              darkMode
                ? 'bg-zinc-900/60 border-zinc-800/80 shadow-2xl'
                : 'bg-white border-slate-200 shadow-lg'
            }`}
          >
            <div className="flex justify-between items-start pb-4 border-b border-zinc-800/40">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">Active Stage</span>
                <h3 className="text-lg font-black text-white">{currentLevel.id}. {currentLevel.title}</h3>
              </div>
              <span className={`px-2 py-1 text-[9px] font-extrabold uppercase rounded border ${
                currentLevel.difficulty === 'Easy' ? 'border-green-500/30 text-green-400 bg-green-500/5' :
                currentLevel.difficulty === 'Medium' ? 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5' :
                currentLevel.difficulty === 'Hard' ? 'border-red-500/30 text-red-400 bg-red-500/5' :
                'border-purple-500/30 text-purple-400 bg-purple-500/5'
              }`}>
                {currentLevel.difficulty}
              </span>
            </div>

            {/* Dashboard grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* Score */}
              <div className={`p-4 rounded-xl border ${darkMode ? 'bg-zinc-950/50 border-zinc-800/50' : 'bg-slate-50 border-slate-100'}`}>
                <div className="text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">Score</div>
                <div className="text-2xl font-black font-mono text-red-500 tracking-wider drop-shadow-[0_0_8px_rgba(239,68,68,0.2)]">
                  {stats.score.toString().padStart(6, '0')}
                </div>
              </div>

              {/* High Score */}
              <div className={`p-4 rounded-xl border ${darkMode ? 'bg-zinc-950/50 border-zinc-800/50' : 'bg-slate-50 border-slate-100'}`}>
                <div className="text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">High Score</div>
                <div className="text-2xl font-black font-mono text-yellow-400 tracking-wider">
                  {highScore.toString().padStart(6, '0')}
                </div>
              </div>

              {/* Coins */}
              <div className={`p-4 rounded-xl border ${darkMode ? 'bg-zinc-950/50 border-zinc-800/50' : 'bg-slate-50 border-slate-100'} flex items-center justify-between`}>
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">Coins</div>
                  <div className="text-2xl font-black font-mono text-yellow-500">
                    x{stats.coins.toString().padStart(2, '0')}
                  </div>
                </div>
                <div className="text-2xl animate-bounce">🪙</div>
              </div>

              {/* Lives */}
              <div className={`p-4 rounded-xl border ${darkMode ? 'bg-zinc-950/50 border-zinc-800/50' : 'bg-slate-50 border-slate-100'} flex items-center justify-between`}>
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-zinc-500 tracking-wider">Lives</div>
                  <div className="flex gap-1 mt-1.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <span
                        key={i}
                        className={`text-lg transition ${
                          i < stats.lives ? 'text-red-500 drop-shadow-[0_0_4px_rgba(239,68,68,0.5)]' : 'text-zinc-700 saturate-0'
                        }`}
                      >
                        ❤️
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-xs uppercase font-extrabold text-zinc-500">
                  {stats.lives} left
                </div>
              </div>
            </div>
          </div>

          {/* ACHIEVEMENTS CARD */}
          <div
            className={`p-6 rounded-2xl border flex flex-col gap-4 ${
              darkMode
                ? 'bg-zinc-900/60 border-zinc-800/80 shadow-2xl'
                : 'bg-white border-slate-200 shadow-lg'
            }`}
          >
            <h3 className="text-sm font-extrabold uppercase text-zinc-500 tracking-wider pb-2 border-b border-zinc-800/40 flex justify-between items-center">
              <span>Achievements Progress</span>
              <span className="text-xs text-yellow-500 font-bold font-mono">
                {achievements.filter((a) => a.unlocked).length}/{achievements.length}
              </span>
            </h3>

            <div className="flex flex-col gap-3">
              {achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`flex gap-3 p-3 border rounded-xl items-center transition ${
                    ach.unlocked
                      ? 'border-yellow-500/20 bg-yellow-500/5'
                      : darkMode
                      ? 'border-zinc-800/50 bg-zinc-950/30 opacity-50'
                      : 'border-slate-100 bg-slate-50/50 opacity-60'
                  }`}
                >
                  <span className="text-2xl">{ach.icon}</span>
                  <div>
                    <h4 className={`text-xs font-extrabold ${ach.unlocked ? 'text-yellow-400' : 'text-zinc-400'}`}>
                      {ach.title}
                    </h4>
                    <p className="text-[10px] text-zinc-500">{ach.desc}</p>
                  </div>
                  {ach.unlocked && <span className="ml-auto text-xs text-yellow-500 font-bold">✓</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
