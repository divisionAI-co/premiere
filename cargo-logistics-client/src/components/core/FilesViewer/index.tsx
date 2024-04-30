const FilesViewer = ({ files, limit = 2 }) => {
  return (
    <div className="grid grid-cols-2">
      {Array.isArray(files) &&
        new Array(limit).fill(undefined).map((_, index) => (
          <div
            key={index}
            style={{ position: "relative", marginBottom: "10px" }}
          >
            {files[index] ? (
              files[index].content.startsWith("image/") ||
              files[index].content.startsWith("data:image") ? (
                <div>
                  <img
                    src={files[index].content}
                    alt={files[index].name}
                    className="w-[122px]"
                  />
                </div>
              ) : (
                <iframe
                  src={URL.createObjectURL(files[index])}
                  title={files[index].name}
                  className="w-[122px]"
                />
              )
            ) : (
              <div>Placeholder</div>
            )}
          </div>
        ))}
    </div>
  );
};

export default FilesViewer;
