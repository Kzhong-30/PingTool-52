'use client';

import React, { useState, useEffect } from 'react';
import Metronome from '@/components/Metronome';
import { Music, Clock, Lightbulb, History } from 'lucide-react';

const PRESET_BPM = [
  { name: 'Largo', bpm: 60, description: '广板' },
  { name: 'Adagio', bpm: 75, description: '柔板' },
  { name: 'Andante', bpm: 90, description: '行板' },
  { name: 'Moderato', bpm: 110, description: '中板' },
  { name: 'Allegro', bpm: 120, description: '快板' },
  { name: 'Vivace', bpm: 160, description: '活泼的快板' },
  { name: 'Presto', bpm: 180, description: '急板' },
];

const TIPS = [
  {
    title: '从慢速开始',
    content: '刚开始练习时，选择较慢的速度，确保每个音符都准确，然后再逐渐提高速度。',
  },
  {
    title: '数拍练习',
    content: '跟着节拍器大声数拍子，特别是在复杂的节奏中，这有助于培养内在节奏感。',
  },
  {
    title: '分段练习',
    content: '将乐曲分成小段落，逐段使用节拍器练习，掌握后再组合起来。',
  },
  {
    title: '注意重音',
    content: '每小节的第一拍通常有重音，注意听节拍器的重音提示，培养小节感。',
  },
];

const MetronomePage: React.FC = () => {
  const [recentBpm, setRecentBpm] = useState<number[]>([]);

  useEffect(() => {
    const savedRecent = localStorage.getItem('recentBpmHistory');
    if (savedRecent) {
      try {
        setRecentBpm(JSON.parse(savedRecent));
      } catch (e) {
        console.error('Failed to parse recent BPM history:', e);
      }
    }
  }, []);

  const addToRecentBpm = (bpm: number) => {
    setRecentBpm((prev) => {
      const filtered = prev.filter((b) => b !== bpm);
      const updated = [bpm, ...filtered].slice(0, 10);
      localStorage.setItem('recentBpmHistory', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-2xl mb-4">
            <Music className="w-8 h-8 text-indigo-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
            节拍器
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            精准的节奏训练工具，帮助你建立稳定的节奏感，提升演奏水平
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Metronome />

            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-purple-100 rounded-xl">
                  <Clock className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">速度预设</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PRESET_BPM.map((preset) => (
                  <button
                    key={preset.bpm}
                    onClick={() => {
                      const settings = JSON.parse(
                        localStorage.getItem('metronomeSettings') || '{}'
                      );
                      const newSettings = { ...settings, bpm: preset.bpm };
                      localStorage.setItem(
                        'metronomeSettings',
                        JSON.stringify(newSettings)
                      );
                      addToRecentBpm(preset.bpm);
                      window.location.reload();
                    }}
                    className="p-4 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl hover:from-purple-100 hover:to-indigo-100 transition-all group"
                  >
                    <div className="text-2xl font-bold text-indigo-600 group-hover:text-indigo-700">
                      {preset.bpm}
                    </div>
                    <div className="text-sm font-semibold text-gray-700 mt-1">
                      {preset.name}
                    </div>
                    <div className="text-xs text-gray-500">{preset.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-amber-100 rounded-xl">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">练习技巧</h2>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {TIPS.map((tip, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-100"
                  >
                    <h3 className="font-semibold text-gray-900 mb-2">
                      {index + 1}. {tip.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {tip.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 bg-teal-100 rounded-xl">
                  <History className="w-5 h-5 text-teal-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">最近使用</h3>
              </div>
              {recentBpm.length > 0 ? (
                <div className="space-y-2">
                  {recentBpm.map((bpm, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        const settings = JSON.parse(
                          localStorage.getItem('metronomeSettings') || '{}'
                        );
                        const newSettings = { ...settings, bpm };
                        localStorage.setItem(
                          'metronomeSettings',
                          JSON.stringify(newSettings)
                        );
                        window.location.reload();
                      }}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <span className="text-lg font-bold text-gray-900">{bpm}</span>
                      <span className="text-sm text-gray-500">BPM</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <History className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">暂无使用记录</p>
                </div>
              )}
              {recentBpm.length > 0 && (
                <button
                  onClick={() => {
                    localStorage.removeItem('recentBpmHistory');
                    setRecentBpm([]);
                  }}
                  className="w-full mt-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  清除历史记录
                </button>
              )}
            </div>

            <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl shadow-xl p-6 text-white">
              <h3 className="text-lg font-bold mb-3">速度术语参考</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-indigo-200">Largo (广板)</span>
                  <span className="font-semibold">40-60 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Adagio (柔板)</span>
                  <span className="font-semibold">66-76 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Andante (行板)</span>
                  <span className="font-semibold">76-108 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Moderato (中板)</span>
                  <span className="font-semibold">108-120 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Allegro (快板)</span>
                  <span className="font-semibold">120-168 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Vivace (活泼板)</span>
                  <span className="font-semibold">168-176 BPM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-indigo-200">Presto (急板)</span>
                  <span className="font-semibold">168-200 BPM</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetronomePage;
