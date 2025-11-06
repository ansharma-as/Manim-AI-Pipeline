import manimApi from '../api/manimApi'

function VideoPlayer({ job }) {
  if (!job) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Preview</h2>
        <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
          <p className="text-gray-500">Select a job to view</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Preview</h2>

      {job.status === 'pending' && (
        <div className="flex items-center justify-center h-64 bg-yellow-50 rounded-lg">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-600 mb-4"></div>
            <p className="text-yellow-700 font-medium">Waiting to start...</p>
          </div>
        </div>
      )}

      {job.status === 'running' && (
        <div className="flex items-center justify-center h-64 bg-blue-50 rounded-lg">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-blue-700 font-medium">Generating animation...</p>
            <p className="text-sm text-blue-600 mt-2">
              AI is creating and refining the code
            </p>
          </div>
        </div>
      )}

      {job.status === 'failed' && (
        <div className="flex items-center justify-center h-64 bg-red-50 rounded-lg">
          <div className="text-center px-4">
            <svg
              className="mx-auto h-12 w-12 text-red-600 mb-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-red-700 font-medium">Generation failed</p>
            <p className="text-sm text-red-600 mt-2">
              {job.error || 'Maximum iterations reached'}
            </p>
          </div>
        </div>
      )}

      {job.status === 'completed' && (
        <div>
          <div className="bg-gray-900 rounded-lg overflow-hidden mb-4">
            <video
              controls
              className="w-full"
              src={manimApi.getVideoUrl(job.jobId)}
            >
              Your browser does not support the video tag.
            </video>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-medium text-gray-700">Prompt:</h3>
              <p className="text-sm text-gray-900 mt-1">{job.prompt}</p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700">Details:</h3>
              <div className="text-sm text-gray-600 mt-1 space-y-1">
                <p>Status: <span className="text-green-600 font-medium">Completed</span></p>
                <p>Created: {new Date(job.createdAt).toLocaleString()}</p>
                {job.completedAt && (
                  <p>Completed: {new Date(job.completedAt).toLocaleString()}</p>
                )}
              </div>
            </div>

            <a
              href={manimApi.getVideoUrl(job.jobId)}
              download={`animation-${job.jobId}.mp4`}
              className="block w-full text-center bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors font-medium"
            >
              Download Video
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

export default VideoPlayer
