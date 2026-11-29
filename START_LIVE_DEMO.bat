@echo off
echo ==============================================================================
echo UrbanGen AI - Official External Examination Live Demonstration Platform
echo MIT Academy of Engineering, Pune | Generative Artificial Intelligence
echo ==============================================================================
echo.
echo Starting Streamlit Web Application on port 8501...
echo Once started, open another terminal and run:
echo     npx localtunnel --port 8501
echo or:
echo     ngrok http 8501
echo to get your instant public link for the external examiner!
echo.
streamlit run streamlit_app.py
pause
