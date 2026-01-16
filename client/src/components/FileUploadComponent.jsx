import React, { useState } from 'react';
import { CloudUpload } from 'lucide-react';

export const FileUploadComponent = () => {
  const [fileName, setFileName] = useState(null);

  const handleUploadFile = () => {
    const input_elem = document.createElement("input");
    input_elem.setAttribute("type", "file");
    input_elem.setAttribute("accept", "application/pdf");
    input_elem.click();

    input_elem.addEventListener("change", async () => {
      if (input_elem.files && input_elem.files.length > 0) {
        const file = input_elem.files.item(0);
        if (file) {
          setFileName(file.name);

          const formData = new FormData();
          formData.append('pdf', file);

          try {
            const res = await fetch(import.meta.env.VITE_POST_FILE_UPLOAD_URL, {
              method: "POST",
              body: formData,
            });

            if (res.ok) {
              console.log("File uploaded successfully!");
            } else {
              console.error("Upload failed");
            }
          } catch (error) {
            console.error("Error uploading file:", error);
          }
        }
      }
    });
  };

  return (
    <div className='flex flex-col items-center justify-center'>
      <h2 className='text-3xl font-bold p-4'>Welcome to DocMaster</h2>
    
    <div className='flex flex-col items-center justify-center w-full max-w-md mx-auto bg-gray-100 p-6 rounded-lg shadow-md'>
      <h3 className='text-2xl font-bold mb-4 text-gray-700'>Upload your PDF</h3>

      <div
        className='flex flex-col items-center justify-center border-2 border-dashed border-gray-400 rounded-lg p-6 w-full hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer'
        onClick={handleUploadFile}
      >
        <CloudUpload size={50} className='text-gray-500 mb-2' />
        <p className='text-gray-600'>
          {fileName ? `Uploaded: ${fileName}` : 'Click to upload or drag and drop'}
        </p>
      </div>

      {fileName && (
        <button
          className='mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition'
          onClick={handleUploadFile}
        >
          Upload another
        </button>
      )}
    </div>

    </div>
  );
};
