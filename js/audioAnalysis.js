// Audio Analysis for Filler Word Detection

class AudioAnalyzer {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.dataArray = null;
        this.bufferLength = null;
        this.isAnalyzing = false;
        
        this.silenceThreshold = 30;
        this.speechThreshold = 40;
        this.fillerDetectionThreshold = 50;
        
        this.lastSpeechTime = 0;
        this.speechStartTime = 0;
        this.isSpeaking = false;
        this.shortSoundCount = 0;
        this.fillerWordCount = 0;
        
        this.analysisInterval = null;
    }

    async initialize(stream) {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 2048;
            this.bufferLength = this.analyser.frequencyBinCount;
            this.dataArray = new Uint8Array(this.bufferLength);
            
            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.microphone.connect(this.analyser);
            
            console.log('Audio analyzer initialized');
            return true;
        } catch (error) {
            console.error('Error initializing audio analyzer:', error);
            return false;
        }
    }

    start() {
        if (!this.audioContext || this.isAnalyzing) return;
        
        this.isAnalyzing = true;
        this.analysisInterval = setInterval(() => this.analyzeAudio(), 50);
        console.log('Audio analysis started');
    }

    stop() {
        if (this.analysisInterval) {
            clearInterval(this.analysisInterval);
            this.analysisInterval = null;
        }
        this.isAnalyzing = false;
        
        if (this.audioContext) {
            this.audioContext.close();
        }
    }

    analyzeAudio() {
        if (!this.analyser) return;
        
        this.analyser.getByteFrequencyData(this.dataArray);
        
        // Calculate average volume
        let sum = 0;
        for (let i = 0; i < this.bufferLength; i++) {
            sum += this.dataArray[i];
        }
        const average = sum / this.bufferLength;
        
        const now = Date.now();
        
        // Detect speech vs silence
        if (average > this.speechThreshold) {
            if (!this.isSpeaking) {
                // Speech started
                this.isSpeaking = true;
                this.speechStartTime = now;
            }
            this.lastSpeechTime = now;
            
            // Detect short bursts that might be filler words
            // Filler words like "um", "uh" are typically:
            // - Short duration (100-400ms)
            // - Medium volume
            // - Followed by pause
            const speechDuration = now - this.speechStartTime;
            
            if (speechDuration > 100 && speechDuration < 400 && average > this.fillerDetectionThreshold) {
                // Potential filler word detected
                this.detectPotentialFiller(average, speechDuration);
            }
        } else if (average < this.silenceThreshold) {
            if (this.isSpeaking) {
                // Speech ended
                const speechDuration = now - this.speechStartTime;
                
                // Check if this was a short sound (potential filler)
                if (speechDuration > 80 && speechDuration < 500) {
                    this.shortSoundCount++;
                    console.log(`🎤 Short sound detected (${speechDuration}ms) - potential filler`);
                }
                
                this.isSpeaking = false;
            }
        }
    }

    detectPotentialFiller(volume, duration) {
        // Detect VERY short sounds typical of "um", "uh", "er"
        // These are distinct from regular words which are longer
        const now = Date.now();
        
        // Avoid double-counting (debounce)
        if (now - this.lastFillerDetection < 1000) return;
        
        // Strict thresholds - only catch very short sounds
        // Duration: 100-300ms (um/uh are VERY short, regular words are longer)
        // Volume: 45-75 (medium volume, not too loud/quiet)
        if (duration >= 100 && duration <= 300 && volume > 45 && volume < 75) {
            this.fillerWordCount++;
            this.lastFillerDetection = now;
            console.log(`🎯 FILLER DETECTED! Duration: ${duration}ms, Volume: ${volume.toFixed(1)}`);
            
            // Trigger callback if set
            if (this.onFillerDetected) {
                this.onFillerDetected();
            }
        } else if (duration > 300) {
            // Log when we skip longer sounds (likely real words)
            if (Math.random() < 0.1) { // Log 10% to avoid spam
                console.log(`⏭️ Skipped (too long): ${duration}ms - likely a word, not filler`);
            }
        }
    }

    getFillerCount() {
        return this.fillerWordCount;
    }

    reset() {
        this.shortSoundCount = 0;
        this.fillerWordCount = 0;
        this.lastFillerDetection = 0;
    }
}
