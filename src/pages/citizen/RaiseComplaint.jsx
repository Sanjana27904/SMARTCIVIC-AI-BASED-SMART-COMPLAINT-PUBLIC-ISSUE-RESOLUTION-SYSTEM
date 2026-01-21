import React, { useState, useRef, useEffect } from "react";
import "./RaiseComplaint.css";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const RaiseComplaint = () => {
  const { user } = useAuth();

  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [description, setDescription] = useState("");
  
  const [files, setFiles] = useState([]);


  /* CAMERA */
  const [cameraOpen, setCameraOpen] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);

  /* LOCATION */
  const [location, setLocation] = useState(null);

  const videoRef = useRef(null);

  /* CAMERA PREVIEW */
  useEffect(() => {
    if (cameraOpen && videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [cameraOpen, mediaStream]);

  const handleFileChange = (e) => {
  const selectedFiles = Array.from(e.target.files);
  setFiles((prev) => [...prev, ...selectedFiles]);
};


  /* CAMERA */
  const openCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    setMediaStream(stream);
    setCameraOpen(true);
  };

  const closeCamera = () => {
    mediaStream?.getTracks().forEach((t) => t.stop());
    setCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) return;
      setFiles([new File([blob], "photo.png", { type: "image/png" })]);
      closeCamera();
    });
  };

  /* LOCATION */
  const getLocation = () => {
    navigator.geolocation.getCurrentPosition((pos) =>
      setLocation({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      })
    );
  };

  /* 🚀 SUBMIT (FINAL FIX) */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!description.trim()) {
      alert("Please provide a description");
      return;
    }

    try {
      await addDoc(collection(db, "complaints"), {
        userId: user?.uid || "anonymous",
        description: description.trim(),
        category,
        customCategory,
        location,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      alert("Complaint submitted successfully");

      setDescription("");
      setCategory("");
      setCustomCategory("");
      setFiles([]);
      setLocation(null);
    } catch (error) {
      console.error(error);
      alert("Failed to submit complaint");
    }
  };

  return (
    <div className="raise-page">
      <div className="raise-container">
        <h2 className="raise-title">Raise Complaint</h2>

        <form className="raise-form" onSubmit={handleSubmit}>
          <select value={category} onChange={(e) => setCategory(e.target.value)} required>
            <option value="">Select Category</option>
            <option>Road</option>
            <option>Water</option>
            <option>Electricity</option>
            <option>Garbage</option>
            <option>Other</option>
          </select>

          {category === "Other" && (
            <input
              placeholder="Specify problem"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
            />
          )}

          <textarea
            placeholder="Describe issue"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <button type="button" onClick={getLocation}>📍 Get Location</button>
          <input type="file" multiple onChange={handleFileChange} />
          <button type="button" onClick={openCamera}>📷 Open Camera</button>

          <button type="submit" className="submit-btn">
            Submit Complaint
          </button>
        </form>

        {cameraOpen && (
          <div className="modal-overlay">
            <div className="modal camera-modal">
              <video ref={videoRef} autoPlay playsInline />
              <button onClick={capturePhoto}>📸 Capture</button>
              <button onClick={closeCamera}>❌ Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RaiseComplaint;
