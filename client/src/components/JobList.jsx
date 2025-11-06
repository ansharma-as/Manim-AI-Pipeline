function JobList({ jobs, selectedJob, onSelectJob, onDeleteJob, onRefresh }) {
  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      case 'running':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-yellow-100 text-yellow-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return '✓'
      case 'failed':
        return '✗'
      case 'running':
        return '⟳'
      default:
        return '⋯'
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-900">Jobs</h2>
        <button
          onClick={onRefresh}
          className="px-3 py-1 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          ↻ Refresh
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">No jobs yet</p>
          <p className="text-sm text-gray-400 mt-2">
            Create your first animation to get started
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {jobs.map((job) => (
            <div
              key={job.jobId}
              onClick={() => onSelectJob(job.jobId)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedJob === job.jobId
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        job.status
                      )}`}
                    >
                      {getStatusIcon(job.status)} {job.status}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-gray-900 mb-1 line-clamp-2">
                    {job.prompt}
                  </p>

                  <p className="text-xs text-gray-500">
                    {formatDate(job.createdAt)}
                  </p>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm('Delete this job?')) {
                      onDeleteJob(job.jobId)
                    }
                  }}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                  title="Delete job"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default JobList
