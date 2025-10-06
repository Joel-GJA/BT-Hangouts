import streamlit as st
import pandas as pd


import streamlit as st

def hero_section():
    st.markdown(
        """
        <style>
        .hero-section {
            display: flex;
            background-color: #f0f2f6; /* Light gray background */
            padding: 400px 500px;
            text-align: center;
        }
        .hero-title {
            font-size: 3em;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }
        .hero-subtitle {
            font-size: 1.2em;
            color: #555;
            margin-bottom: 20px;
        }
        .hero-button {
            background-color: #4CAF50; /* Green button */
            color: white;
            padding: 12px 24px;
            border: none;
            border-radius: 5px;
            font-size: 1.1em;
            cursor: pointer;
            text-decoration: none; /* For links if used */
        }
        .hero-button:hover {
            background-color: #45a049;
        }
        </style>
        """,
        unsafe_allow_html=True
    )

    st.markdown('<div class="hero-section">', unsafe_allow_html=True)
    st.markdown('<h1 class="hero-title">Welcome to Our Awesome App!</h1>', unsafe_allow_html=True)
    st.markdown('<p class="hero-subtitle">Discover amazing features and unlock new possibilities.</p>', unsafe_allow_html=True)
    st.button("Get Started", key="hero_button") # Use a key for the button
    st.markdown('</div>', unsafe_allow_html=True)

# Call the hero section function in your main app
if __name__ == "__main__":
    hero_section()
    st.write("Rest of your app content goes here...")