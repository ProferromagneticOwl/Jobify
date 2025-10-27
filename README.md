# Jobify - Interview Confidence Trainer

A free, browser-based tool that helps students practice and improve their interview skills by analyzing eye contact, speech clarity, and overall confidence.

## 🎯 Features

- **Eye Contact Tracking**: Real-time analysis of eye contact using AI face detection
- **Speech Analysis**: Evaluates speaking pace, clarity, and filler word usage
- **Confidence Scoring**: Comprehensive scoring system with detailed feedback
- **Privacy-First**: All processing happens locally in your browser - no data is uploaded
- **100% Free**: No subscriptions, no accounts, completely free to use

## 🚀 Getting Started

### Requirements

- Modern web browser (Chrome, Edge, or Safari recommended)
- Webcam and microphone
- Internet connection (for loading AI models)

### How to Use

1. Open `index.html` in your web browser
2. Click "Start Practice Session"
3. Allow camera and microphone permissions when prompted
4. Practice speaking as if in an interview
5. Click "Stop Session" when done to see your results

## 📊 What Gets Analyzed

### Eye Contact (30% of score)
- Tracks whether you're looking at the camera
- Measures percentage of time maintaining eye contact
- Provides real-time feedback

### Speaking Pace (20% of score)
- Measures words per minute (WPM)
- Optimal range: 120-150 WPM
- Identifies if you're speaking too fast or too slow

### Filler Words (15% of score)
- Detects common fillers: "um", "uh", "like", "you know", etc.
- Counts and highlights filler words in transcript
- Shows most frequently used fillers

### Speech Clarity (25% of score)
- Combination of pace and filler word analysis
- Evaluates overall articulation
- Provides actionable feedback

### Overall Presence (10% of score)
- General confidence and stability
- Consistency throughout session

## 🛠️ Technical Details

### Technologies Used

- **HTML5/CSS3/JavaScript**: Core web technologies
- **TensorFlow.js**: Machine learning framework
- **MediaPipe Face Mesh**: Face landmark detection
- **Web Speech API**: Speech recognition
- **WebRTC**: Camera and microphone access

### Browser Compatibility

- ✅ Chrome/Edge (Recommended)
- ✅ Safari
- ⚠️ Firefox (Limited speech recognition support)

## 📁 Project Structure

```
Jobify/
├── index.html              # Main HTML file
├── css/
│   └── styles.css         # Styling
├── js/
│   ├── app.js             # Main application logic
│   ├── faceDetection.js   # Face & eye tracking
│   ├── speechAnalysis.js  # Speech recognition & analysis
│   └── scoring.js         # Confidence scoring algorithm
└── README.md              # This file
```

## 🎓 For Students

This tool is designed specifically for students preparing for:
- College interviews
- Job interviews
- Scholarship interviews
- Public speaking practice

### Tips for Best Results

1. **Good Lighting**: Ensure your face is well-lit
2. **Stable Position**: Keep your head relatively still
3. **Look at Camera**: Treat the camera as the interviewer's eyes
4. **Speak Naturally**: Don't try to be perfect, just be yourself
5. **Practice Regularly**: Improvement comes with practice

## 🔒 Privacy & Security

- **No Data Collection**: Nothing is recorded or stored
- **Local Processing**: All AI runs in your browser
- **No Account Required**: Use immediately without signing up
- **No Tracking**: No analytics or user tracking

## 💡 Business Project Context

This project was created as part of a high school business development project to:
- Identify market gaps in interview preparation tools
- Demonstrate technical feasibility of a student-focused solution
- Provide a free alternative to expensive enterprise tools
- Show understanding of competitive landscape and differentiation

### Market Positioning

**Target Market**: High school and college students preparing for interviews

**Competitive Advantages**:
- 100% free (vs. $79-$99/year for competitors)
- No account required
- Privacy-focused
- Instant access via web browser

**Competitors**:
- Yoodli ($99/year)
- Big Interview ($79-149)
- HireVue (Enterprise, $35K+)
- InterviewStream (Enterprise, $6K+)

## 🤝 Contributing

This is an educational project. Feel free to:
- Fork and modify for your own use
- Suggest improvements
- Report bugs
- Share with other students

## 📝 License

This project is open source and available for educational use.

## 🙏 Acknowledgments

- TensorFlow.js team for the ML framework
- MediaPipe for face detection models
- Web Speech API for speech recognition

## 📧 Support

For questions or issues, please refer to the browser console for error messages.

---

**Made for students, by students 💙**
