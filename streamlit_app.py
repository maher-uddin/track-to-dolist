import io

import qrcode
import streamlit as st
from PIL import Image

st.set_page_config(page_title="QR Studio", page_icon="🔳", layout="centered")

st.title("QR Studio")
st.caption("Generate QR codes from URLs or plain text — right in your browser.")

if "history" not in st.session_state:
    st.session_state.history = []

content = st.text_area("Content", placeholder="https://example.com or any text", height=100)

col1, col2, col3 = st.columns(3)
with col1:
    foreground = st.color_picker("Foreground", "#000000")
with col2:
    background = st.color_picker("Background", "#FFFFFF")
with col3:
    size = st.slider("Size (px)", 128, 1024, 512, step=128)

title = st.text_input("Title (optional)", placeholder="e.g. My Wi-Fi QR")

if st.button("Generate QR Code", type="primary", disabled=not content.strip()):
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(content.strip())
    qr.make(fit=True)

    img = qr.make_image(fill_color=foreground, back_color=background).convert("RGB")
    img = img.resize((size, size), Image.NEAREST)

    st.session_state.last_image = img
    st.session_state.last_content = content.strip()
    st.session_state.last_title = title.strip() or "qr-code"
    st.session_state.history.insert(
        0, {"title": st.session_state.last_title, "content": st.session_state.last_content}
    )
    st.session_state.history = st.session_state.history[:20]

if "last_image" in st.session_state:
    st.image(st.session_state.last_image, caption=st.session_state.last_title, use_container_width=True)

    buf = io.BytesIO()
    st.session_state.last_image.save(buf, format="PNG")
    st.download_button(
        "Download PNG",
        data=buf.getvalue(),
        file_name=f"{st.session_state.last_title}.png",
        mime="image/png",
    )

if st.session_state.history:
    st.subheader("Recently generated")
    for item in st.session_state.history:
        st.markdown(f"- **{item['title']}** — `{item['content'][:60]}`")

st.divider()
st.caption("Note: history is kept only for this browser session. The full-stack version with persistent storage is in `client/` and `server/`.")
