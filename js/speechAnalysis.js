// Speech Recognition and Analysis Module

class SpeechAnalyzer {
    constructor() {
        this.recognition = null;
        this.isListening = false;
        this.transcript = '';
        this.fillerWords = ['um', 'uh', 'er', 'err', 'erm', 'ah', 'like', 'so', 'actually', 'basically', 'literally'];
        this.fillerCount = {};
        this.totalFillers = 0;
        this.wordCount = 0;
        this.startTime = null;
        this.speechSegments = [];
        this.lastSpeechTime = null;
        this.pauseCount = 0;
        this.lastInterim = '';
        this.detectedFillers = new Set(); // Track already detected fillers
        
        this.initializeRecognition();
    }

    initializeRecognition() {
        // Check for browser support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.error('Speech recognition not supported in this browser');
            return false;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        // Initialize filler word counts
        this.fillerWords.forEach(word => {
            this.fillerCount[word] = 0;
        });

        this.setupRecognitionHandlers();
        return true;
    }

    setupRecognitionHandlers() {
        this.recognition.onstart = () => {
            console.log('Speech recognition started');
            this.isListening = true;
            this.startTime = Date.now();
        };

        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                
                if (event.results[i].isFinal) {
                    finalTranscript += transcript + ' ';
                    this.analyzeSegment(transcript);
                } else {
                    interimTranscript += transcript;
                    // Don't check interim - causes double counting
                }
            }

            if (finalTranscript) {
                this.transcript += finalTranscript;
                this.updateSpeechTiming();
            }

            // Trigger callback if set
            if (this.onTranscriptUpdate) {
                this.onTranscriptUpdate(this.transcript, interimTranscript);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            
            // Restart if it's a network error or no-speech
            if (event.error === 'no-speech' || event.error === 'network') {
                if (this.isListening) {
                    setTimeout(() => {
                        if (this.isListening) {
                            this.recognition.start();
                        }
                    }, 1000);
                }
            }
        };

        this.recognition.onend = () => {
            // Restart if still supposed to be listening
            if (this.isListening) {
                try {
                    this.recognition.start();
                } catch (error) {
                    console.log('Recognition restart delayed');
                }
            }
        };
    }

    checkInterimForFillers(interimText) {
        // Web Speech API often shows fillers in interim results before filtering them
        const lowerInterim = interimText.toLowerCase().trim();
        
        // Create a unique key for this interim segment
        const timestamp = Date.now();
        
        // Check for filler words at the end of interim text (most recent speech)
        const words = lowerInterim.split(/\s+/);
        const recentWords = words.slice(-3); // Check last 3 words
        
        recentWords.forEach(word => {
            const cleanWord = word.replace(/[.,!?;:]/g, '');
            
            // Check if it's a filler and we haven't counted it recently
            if (this.fillerWords.includes(cleanWord)) {
                const fillerKey = `${cleanWord}-${timestamp}`;
                if (!this.detectedFillers.has(fillerKey)) {
                    this.fillerCount[cleanWord] = (this.fillerCount[cleanWord] || 0) + 1;
                    this.totalFillers++;
                    this.detectedFillers.add(fillerKey);
                    console.log('🎯 Detected filler in interim:', cleanWord);
                    
                    // Clean up old detections (older than 2 seconds)
                    setTimeout(() => this.detectedFillers.delete(fillerKey), 2000);
                }
            }
        });
        
        this.lastInterim = lowerInterim;
    }

    analyzeSegment(text) {
        const words = text.toLowerCase().trim().split(/\s+/).filter(w => w.length > 0);
        this.wordCount += words.length;

        console.log('📝 Analyzing segment:', text);
        console.log('Words found:', words);

        // Count filler words - check each word
        words.forEach((word, index) => {
            // Remove punctuation for matching
            const cleanWord = word.replace(/[.,!?;:]/g, '');
            
            // Check single word fillers
            if (this.fillerWords.includes(cleanWord)) {
                this.fillerCount[cleanWord] = (this.fillerCount[cleanWord] || 0) + 1;
                this.totalFillers++;
                console.log('✓ Found filler word in final:', cleanWord);
            }
        });

        // Check multi-word fillers
        const lowerText = text.toLowerCase();
        const multiWordFillers = ['you know', 'i mean', 'kind of', 'sort of'];
        multiWordFillers.forEach(filler => {
            const count = (lowerText.match(new RegExp(filler, 'g')) || []).length;
            if (count > 0) {
                this.fillerCount[filler] = (this.fillerCount[filler] || 0) + count;
                this.totalFillers += count;
                console.log('✓ Found multi-word filler:', filler, 'count:', count);
            }
        });

        // Track speech segments for pause analysis
        this.speechSegments.push({
            text: text,
            timestamp: Date.now(),
            wordCount: words.length
        });
        
        console.log('📊 Total fillers so far:', this.totalFillers);
        console.log('📊 Filler breakdown:', this.fillerCount);
    }

    updateSpeechTiming() {
        const now = Date.now();
        
        if (this.lastSpeechTime) {
            const pauseDuration = now - this.lastSpeechTime;
            // Count pauses longer than 2 seconds
            if (pauseDuration > 2000) {
                this.pauseCount++;
            }
        }
        
        this.lastSpeechTime = now;
    }

    start() {
        if (this.recognition && !this.isListening) {
            try {
                this.recognition.start();
                return true;
            } catch (error) {
                console.error('Error starting speech recognition:', error);
                return false;
            }
        }
        return false;
    }

    stop() {
        if (this.recognition && this.isListening) {
            this.isListening = false;
            this.recognition.stop();
        }
    }

    reset() {
        this.transcript = '';
        this.wordCount = 0;
        this.totalFillers = 0;
        this.pauseCount = 0;
        this.speechSegments = [];
        this.lastSpeechTime = null;
        this.startTime = null;
        this.lastInterim = '';
        this.detectedFillers.clear();
        
        this.fillerWords.forEach(word => {
            this.fillerCount[word] = 0;
        });
    }

    getWordsPerMinute() {
        if (!this.startTime) return 0;
        
        const elapsedMinutes = (Date.now() - this.startTime) / 60000;
        if (elapsedMinutes === 0) return 0;
        
        return Math.round(this.wordCount / elapsedMinutes);
    }

    getPaceScore() {
        const wpm = this.getWordsPerMinute();
        
        // Optimal speaking pace is 120-150 WPM
        if (wpm >= 120 && wpm <= 150) return 'Excellent';
        if (wpm >= 100 && wpm < 120) return 'Good';
        if (wpm >= 80 && wpm < 100) return 'Moderate';
        if (wpm > 150 && wpm <= 180) return 'Fast';
        if (wpm > 180) return 'Too Fast';
        if (wpm > 0) return 'Too Slow';
        return 'No Speech';
    }

    getFillerWordPercentage() {
        if (this.wordCount === 0) return 0;
        return (this.totalFillers / this.wordCount) * 100;
    }

    getFillerScore() {
        const percentage = this.getFillerWordPercentage();
        
        if (percentage < 2) return 'Excellent';
        if (percentage < 5) return 'Good';
        if (percentage < 8) return 'Fair';
        return 'Needs Improvement';
    }

    getClarityScore() {
        // Clarity based on word count and recognition success
        if (this.wordCount === 0) return 'No Speech';
        if (this.wordCount < 20) return 'Limited';
        
        const fillerPercentage = this.getFillerWordPercentage();
        const wpm = this.getWordsPerMinute();
        
        // Good clarity: moderate pace + low fillers
        if (wpm >= 100 && wpm <= 160 && fillerPercentage < 5) {
            return 'Excellent';
        }
        if (wpm >= 80 && wpm <= 180 && fillerPercentage < 8) {
            return 'Good';
        }
        if (fillerPercentage < 10) {
            return 'Fair';
        }
        
        return 'Needs Improvement';
    }

    getTopFillers() {
        const sorted = Object.entries(this.fillerCount)
            .filter(([word, count]) => count > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3);
        
        return sorted;
    }

    highlightFillers(text) {
        let highlighted = text;
        
        // Highlight single word fillers
        this.fillerWords.forEach(filler => {
            const regex = new RegExp(`\\b${filler}\\b`, 'gi');
            highlighted = highlighted.replace(regex, match => `<span class="filler-word">${match}</span>`);
        });
        
        // Highlight multi-word fillers
        const multiWordFillers = ['you know', 'i mean', 'kind of', 'sort of'];
        multiWordFillers.forEach(filler => {
            const regex = new RegExp(filler, 'gi');
            highlighted = highlighted.replace(regex, match => `<span class="filler-word">${match}</span>`);
        });
        
        return highlighted;
    }

    addAudioFiller() {
        // Called when audio analyzer detects a filler
        this.fillerCount['um/uh'] = (this.fillerCount['um/uh'] || 0) + 1;
        this.totalFillers++;
        console.log('✓ Audio filler added to count. Total:', this.totalFillers);
    }

    getAnalytics() {
        return {
            wordCount: this.wordCount,
            wpm: this.getWordsPerMinute(),
            paceScore: this.getPaceScore(),
            totalFillers: this.totalFillers,
            fillerPercentage: this.getFillerWordPercentage().toFixed(1),
            fillerScore: this.getFillerScore(),
            clarityScore: this.getClarityScore(),
            topFillers: this.getTopFillers(),
            pauseCount: this.pauseCount,
            transcript: this.transcript
        };
    }
}
