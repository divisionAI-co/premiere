const FilesViewer = ({ files, limit = 2 }) => {
  return (
    <div>
      {Array.isArray(files) &&
        files.map((file, index) => (
          <div
            key={index}
            style={{ position: "relative", marginBottom: "10px" }}
          >
            {file.type.startsWith("image/") ? (
              <img
                src={URL.createObjectURL(file)}
                alt={file.name}
                className="w-[122px]"
              />
            ) : (
              <iframe
                src={URL.createObjectURL(file)}
                title={file.name}
                className="w-[122px]"
              />
            )}
          </div>
        ))}
    </div>
  );
};

export default FilesViewer;
