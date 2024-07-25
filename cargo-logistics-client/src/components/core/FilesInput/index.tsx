import { useEffect, useMemo, useState } from "react";
import Bin from "../../../assets/Bin.svg";

const FilesInput = ({ limit = 2, preFilledFiles = [], onFilesChange }) => {
  const prefilledMemoized = useMemo(() => {
    return preFilledFiles.map((el) => ({
      type: el?.name.includes(".pdf") ? "pdf" : "image",
      name: el.name,
      content: el.content,
      id: el.id,
      isPrefilled: true,
    }));
  }, [preFilledFiles]);

  const [files, setFiles] = useState(prefilledMemoized);

  const handleChange = (event) => {
    const selectedFiles = Array.from(event.target.files);

    // Filter out invalid file types
    const validFiles = selectedFiles.filter(
      (file) =>
        file.type?.startsWith("image/") || file.type === "application/pdf"
    );

    // Update files state with valid files
    setFiles([...files, ...validFiles.slice(0, limit - files.length)]);
  };

  const handleRemove = (index) => {
    const updatedFiles = [...files];
    updatedFiles.splice(index, 1);
    setFiles(updatedFiles);
  };

  useEffect(() => {
    onFilesChange(files);
  }, [files]);

  return (
    <div className="flex flex-row gap-2">
      {files.map((file, index) => {
        console.log(file, "filee");
        return (
          <div
            key={index}
            style={{ position: "relative", marginBottom: "10px" }}
          >
            {file.type?.startsWith("image") ? (
              <img
                src={
                  file.isPrefilled ? file.content : URL.createObjectURL(file)
                }
                crossOrigin=""
                alt={file.name}
                className="w-[100px] h-[100px]"
              />
            ) : (
              <iframe
                src={file?.content ?? URL.createObjectURL(file)}
                title={file.name}
                className="w-[100px] h-[100px]"
                allow="cross-origin"
              />
            )}
            {/* <span>{file.name}</span> */}
            <button
              onClick={() => handleRemove(index)}
              className="cursor-pointer"
            >
              <img
                src={Bin}
                alt="bin-icon"
                className="width-6"
                crossOrigin=""
              />
            </button>
          </div>
        );
      })}
      {files.length < limit && (
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={handleChange}
          multiple
        />
      )}
    </div>
  );
};

export default FilesInput;
