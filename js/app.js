// Main Application Logic

class JobifyApp {
    constructor() {
        this.faceDetector = new FaceDetector();
        this.audioAnalyzer = new AudioAnalyzer();
        this.speechAnalyzer = new SpeechAnalyzer();
        this.scorer = new ConfidenceScorer();
        
        this.videoElement = null;
        this.canvas = null;
        this.stream = null;
        this.detectionInterval = null;
        this.uiUpdateInterval = null;
        this.sessionStartTime = null;
        this.sessionDuration = 0;
        
        this.currentScreen = 'start';
        
        this.initializeElements();
        this.setupEventListeners();
    }

    initializeElements() {
        // Screens
        this.screens = {
            start: document.getElementById('startScreen'),
            practice: document.getElementById('practiceScreen'),
            results: document.getElementById('resultsScreen')
        };

        // Video elements
        this.videoElement = document.getElementById('videoElement');
        this.canvas = document.getElementById('canvas');

        // Buttons
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.tryAgainBtn = document.getElementById('tryAgainBtn');

        // UI elements
        this.sessionTimer = document.getElementById('sessionTimer');
        this.eyeContactIndicator = document.getElementById('eyeContactIndicator');
        this.eyeContactScore = document.getElementById('eyeContactScore');
        this.eyeContactBar = document.getElementById('eyeContactBar');
        this.paceScore = document.getElementById('paceScore');
        this.paceBar = document.getElementById('paceBar');
        this.fillerCount = document.getElementById('fillerCount');
        this.fillerList = document.getElementById('fillerList');
        this.transcript = document.getElementById('transcript');
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.startSession());
        this.stopBtn.addEventListener('click', () => this.stopSession());
        this.tryAgainBtn.addEventListener('click', () => this.resetApp());

        // Speech analyzer callback
        this.speechAnalyzer.onTranscriptUpdate = (finalTranscript, interimTranscript) => {
            this.updateTranscript(finalTranscript, interimTranscript);
        };
    }

    async startSession() {
        try {
            // Request camera and microphone access
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720 },
                audio: true
            });

            this.videoElement.srcObject = this.stream;

            // Wait for video to be ready
            await new Promise((resolve) => {
                this.videoElement.onloadedmetadata = () => {
                    resolve();
                };
            });

            // Set canvas size to match video
            this.canvas.width = this.videoElement.videoWidth;
            this.canvas.height = this.videoElement.videoHeight;
            
            console.log('📹 Video ready:', {
                width: this.videoElement.videoWidth,
                height: this.videoElement.videoHeight,
                readyState: this.videoElement.readyState,
                paused: this.videoElement.paused
            });

            // Initialize face detection
            const faceDetectionReady = await this.faceDetector.initialize();
            if (!faceDetectionReady) {
                alert('Face detection failed to initialize. Please refresh and try again.');
                return;
            }
            
            // Wait a bit for video to stabilize
            await new Promise(resolve => setTimeout(resolve, 1000));
            console.log('✅ Starting face detection...');

            // Initialize audio analyzer for automatic filler detection
            await this.audioAnalyzer.initialize(this.stream);
            this.audioAnalyzer.onFillerDetected = () => {
                // Add to speech analyzer's count so it shows in breakdown
                this.speechAnalyzer.addAudioFiller();
                this.updateFillerCount();
            };
            this.audioAnalyzer.start();

            // Start speech recognition
            const speechStarted = this.speechAnalyzer.start();
            if (!speechStarted) {
                alert('Speech recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
                return;
            }

            // Switch to practice screen
            this.switchScreen('practice');

            // Start detection and UI updates
            this.sessionStartTime = Date.now();
            this.faceDetector.startDetection();
            this.startDetectionLoop();
            this.startUIUpdateLoop();
            this.startTimer();

        } catch (error) {
            console.error('Error starting session:', error);
            alert('Could not access camera or microphone. Please ensure permissions are granted.');
        }
    }

    stopSession() {
        // Stop all processes
        this.faceDetector.stopDetection();
        this.audioAnalyzer.stop();
        this.speechAnalyzer.stop();
        
        if (this.detectionInterval) {
            clearInterval(this.detectionInterval);
        }
        if (this.uiUpdateInterval) {
            clearInterval(this.uiUpdateInterval);
        }

        // Stop camera stream
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }

        // Calculate session duration
        this.sessionDuration = Math.floor((Date.now() - this.sessionStartTime) / 1000);

        // Generate and display results
        this.showResults();
    }

    startDetectionLoop() {
        // Run face detection at ~10 FPS
        this.detectionInterval = setInterval(async () => {
            await this.faceDetector.detectFace(this.videoElement, this.canvas);
        }, 100);
    }

    startUIUpdateLoop() {
        // Update UI metrics every 500ms
        this.uiUpdateInterval = setInterval(() => {
            this.updateLiveMetrics();
        }, 500);
    }

    startTimer() {
        setInterval(() => {
            if (this.currentScreen === 'practice') {
                const elapsed = Math.floor((Date.now() - this.sessionStartTime) / 1000);
                const minutes = Math.floor(elapsed / 60);
                const seconds = elapsed % 60;
                this.sessionTimer.textContent = 
                    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            }
        }, 1000);
    }

    updateLiveMetrics() {
        // Eye contact
        const eyeContactPercentage = this.faceDetector.getEyeContactPercentage();
        this.eyeContactScore.textContent = `${eyeContactPercentage}%`;
        this.eyeContactBar.style.width = `${eyeContactPercentage}%`;

        // Update eye contact indicator
        if (eyeContactPercentage >= 60) {
            this.eyeContactIndicator.className = 'indicator good';
            this.eyeContactIndicator.querySelector('.indicator-text').textContent = 'Good eye contact!';
        } else if (eyeContactPercentage >= 40) {
            this.eyeContactIndicator.className = 'indicator';
            this.eyeContactIndicator.querySelector('.indicator-text').textContent = 'Moderate eye contact';
        } else {
            this.eyeContactIndicator.className = 'indicator poor';
            this.eyeContactIndicator.querySelector('.indicator-text').textContent = 'Look at camera';
        }

        // Speaking pace
        const wpm = this.speechAnalyzer.getWordsPerMinute();
        this.paceScore.textContent = wpm > 0 ? `${wpm} WPM` : '-- WPM';
        
        // Calculate pace bar (optimal is 120-150 WPM)
        let pacePercentage = 0;
        if (wpm >= 120 && wpm <= 150) {
            pacePercentage = 100;
        } else if (wpm > 0) {
            pacePercentage = Math.max(0, 100 - Math.abs(135 - wpm));
        }
        this.paceBar.style.width = `${pacePercentage}%`;

        // Update filler count
        this.updateFillerCount();
        
        const analytics = this.speechAnalyzer.getAnalytics();
        
        // Show top fillers
        if (analytics.topFillers.length > 0) {
            this.fillerList.textContent = analytics.topFillers
                .map(([word, count]) => `"${word}": ${count}`)
                .join(', ');
        } else {
            this.fillerList.textContent = 'Auto-detecting...';
        }
    }

    updateFillerCount() {
        // Speech analyzer now includes audio fillers
        const totalFillers = this.speechAnalyzer.totalFillers;
        this.fillerCount.textContent = totalFillers;
    }

    updateTranscript(finalTranscript, interimTranscript) {
        const highlighted = this.speechAnalyzer.highlightFillers(finalTranscript);
        const interimText = interimTranscript ? 
            `<span style="color: #9ca3af;">${interimTranscript}</span>` : '';
        
        this.transcript.innerHTML = highlighted + interimText;
        
        // Auto-scroll to bottom
        this.transcript.scrollTop = this.transcript.scrollHeight;
    }

    showResults() {
        // Get analytics (audio fillers already included in speech analyzer)
        const eyeContactPercentage = this.faceDetector.getEyeContactPercentage();
        const speechAnalytics = this.speechAnalyzer.getAnalytics();
        
        console.log('📊 Final Results:', {
            eyeContact: eyeContactPercentage + '%',
            totalFillers: speechAnalytics.totalFillers,
            wordCount: speechAnalytics.wordCount,
            wpm: speechAnalytics.wpm
        });
        
        // Generate detailed report
        const report = this.scorer.generateDetailedReport(eyeContactPercentage, speechAnalytics);

        // Display overall score
        document.getElementById('overallScore').textContent = report.overall.score;

        // Display individual scores
        document.getElementById('resultEyeContact').textContent = report.eyeContact.percentage + '%';
        document.getElementById('eyeContactFeedback').textContent = report.eyeContact.feedback;

        document.getElementById('resultPace').textContent = report.pace.score;
        document.getElementById('paceFeedback').textContent = report.pace.feedback;

        document.getElementById('resultFillers').textContent = report.fillers.score;
        document.getElementById('fillerFeedback').textContent = report.fillers.feedback;

        document.getElementById('resultClarity').textContent = report.clarity.score;
        document.getElementById('clarityFeedback').textContent = report.clarity.feedback;

        // Switch to results screen
        this.switchScreen('results');
    }

    switchScreen(screenName) {
        // Hide all screens
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });

        // Show target screen
        this.screens[screenName].classList.add('active');
        this.currentScreen = screenName;
    }

    resetApp() {
        // Reset all analyzers
        this.faceDetector.resetData();
        this.audioAnalyzer.reset();
        this.speechAnalyzer.reset();

        // Clear UI
        this.transcript.innerHTML = 'Start speaking to see your transcript...';
        this.eyeContactScore.textContent = '--';
        this.paceScore.textContent = '-- WPM';
        this.fillerCount.textContent = '0';
        this.fillerList.textContent = '';
        this.sessionTimer.textContent = '00:00';

        // Return to start screen
        this.switchScreen('start');
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new JobifyApp();
    console.log('Jobify initialized');
});
