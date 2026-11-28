import FileUpload from "../components/FileUpload";

function Home() {
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-primary-700 sm:text-4xl">
        File Chatbot
      </h1>
      <FileUpload />
    </div>
  );
}

export default Home;
