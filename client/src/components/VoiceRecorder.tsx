import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Play, Pause, Upload, StopCircle, Loader2 } from 'lucide-react';
import { voice, upload } from '../services/api';

interface VoiceRecorderProps {
  noteId?: string;
  onUploadComplete?: (url: string) => void;
}

export default function VoiceRecorder({ noteId, onUploadComplete }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [waveform, setWaveform] = useState<number[]>(new Array(20).fill(5));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isRecordingRef = useRef(false);

  const updateWaveform = useCallback(() => {
    if (!analyserRef.current || !isRecordingRef.current) return;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const bars = 20;
    const step = Math.floor(dataArray.length / bars);
    const newWaveform = Array.from({ length: bars }, (_, i) => {
      const value = dataArray[i * step];
      return Math.max(5, (value / 255) * 100);
    });
    setWaveform(newWaveform);
    animationFrameRef.current = requestAnimationFrame(updateWaveform);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
        audioContext.close();
      };

      mediaRecorder.start();
      isRecordingRef.current = true;
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      updateWaveform();
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('无法访问麦克风，请检查权限设置');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      isRecordingRef.current = false;
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setWaveform(new Array(20).fill(5));
    }
  };

  const playAudio = () => {
    if (!audioUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
    }
    audioRef.current.play();
    setIsPlaying(true);
  };

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleUpload = async () => {
    if (!audioBlob) return;
    setIsUploading(true);
    try {
      const file = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });
      const result = await upload.uploadAudio(file);
      if (noteId) {
        await voice.createVoiceNote({
          title: `录音-${new Date().toLocaleString()}`,
          audio_url: result.url,
          duration: recordingTime,
        });
      }
      onUploadComplete?.(result.url);
    } catch (error) {
      console.error('Failed to upload audio:', error);
      alert('上传失败，请重试');
    } finally {
      setIsUploading(false);
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    try {
      const file = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });
      const result = await upload.uploadAudio(file);
      setTranscription('语音已上传，转写功能开发中...');
    } catch (error) {
      console.error('Failed to transcribe audio:', error);
      alert('转写失败，请重试');
    } finally {
      setIsTranscribing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
      <h4 className="text-sm font-semibold text-gray-700 mb-4">语音录制</h4>

      {/* Waveform visualization */}
      <div className="flex items-end justify-center space-x-1 h-16 mb-4">
        {waveform.map((height, i) => (
          <div
            key={i}
            className="w-2 bg-primary-400 rounded-full transition-all duration-75"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>

      {/* Timer */}
      <div className="text-center mb-4">
        <span className="text-2xl font-mono font-medium text-gray-700">
          {formatTime(recordingTime)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center space-x-3">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="p-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
            title="开始录音"
          >
            <Mic className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="p-3 bg-gray-600 text-white rounded-full hover:bg-gray-700 transition-colors shadow-lg animate-pulse"
            title="停止录音"
          >
            <StopCircle className="h-5 w-5" />
          </button>
        )}

        {audioUrl && !isRecording && (
          <>
            {isPlaying ? (
              <button
                onClick={pauseAudio}
                className="p-3 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition-colors"
                title="暂停"
              >
                <Pause className="h-5 w-5" />
              </button>
            ) : (
              <button
                onClick={playAudio}
                className="p-3 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition-colors"
                title="播放"
              >
                <Play className="h-5 w-5" />
              </button>
            )}

            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors disabled:opacity-50"
              title="上传"
            >
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </button>

            <button
              onClick={handleTranscribe}
              disabled={isTranscribing}
              className="px-4 py-2 bg-purple-500 text-white rounded-full hover:bg-purple-600 transition-colors disabled:opacity-50 text-sm font-medium"
            >
              {isTranscribing ? (
                <span className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>转写中...</span>
                </span>
              ) : (
                'AI 转写'
              )}
            </button>
          </>
        )}
      </div>

      {/* Recording indicator */}
      {isRecording && (
        <div className="mt-4 flex items-center justify-center space-x-2">
          <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse" />
          <span className="text-sm text-red-500 font-medium">正在录音...</span>
        </div>
      )}

      {/* Transcription result */}
      {transcription && (
        <div className="mt-4 p-4 bg-white rounded-lg border border-gray-200">
          <h5 className="text-xs font-semibold text-gray-500 uppercase mb-2">转写结果</h5>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{transcription}</p>
        </div>
      )}
    </div>
  );
}
