import { useState, useEffect } from 'react'
import manimApi from './api/manimApi'
import AnimationGenerator from './components/AnimationGenerator'
import JobList from './components/JobList'
import VideoPlayer from './components/VideoPlayer'
import './App.css'

function App() {
  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadJobs()
  }, [])

  const loadJobs = async () => {
    try {
      const data = await manimApi.listJobs({ limit: 100 })
      setJobs(data.jobs)
    } catch (error) {
      console.error('Failed to load jobs:', error)
    }
  }

  const handleGenerate = async (prompt) => {
    setLoading(true)
    try {
      const { jobId } = await manimApi.generateAnimation(prompt)
      const newJob = {
        jobId,
        prompt,
        status: 'pending',
        createdAt: new Date().toISOString(),
      }
      setJobs(prev => [newJob, ...prev])
      setSelectedJob(jobId)

      await manimApi.pollJobUntilComplete(
        jobId,
        (status) => {
          setJobs(prev =>
            prev.map(j => (j.jobId === jobId ? { ...j, ...status } : j))
          )
        },
        2000
      )

      await loadJobs()
    } catch (error) {
      console.error('Failed to generate animation:', error)
      alert('Failed to generate animation: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (jobId) => {
    try {
      await manimApi.deleteJob(jobId)
      setJobs(prev => prev.filter(j => j.jobId !== jobId))
      if (selectedJob === jobId) {
        setSelectedJob(null)
      }
    } catch (error) {
      console.error('Failed to delete job:', error)
      alert('Failed to delete job: ' + error.message)
    }
  }

  const selectedJobData = jobs.find(j => j.jobId === selectedJob)

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Manim AI Pipeline
              </h1>
              
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <AnimationGenerator
              onGenerate={handleGenerate}
              loading={loading}
            />
          </div>

          <div className="lg:col-span-1">
            <JobList
              jobs={jobs}
              selectedJob={selectedJob}
              onSelectJob={setSelectedJob}
              onDeleteJob={handleDelete}
              onRefresh={loadJobs}
            />
          </div>

          <div className="lg:col-span-1">
            <VideoPlayer job={selectedJobData} />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
