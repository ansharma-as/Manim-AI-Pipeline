const API_BASE_URL = 'http://localhost:9090/api';

export const manimApi = {

  async generateAnimation(prompt) {
    const response = await fetch(`${API_BASE_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create job');
    }

    return response.json();
  },

  async getJobStatus(jobId) {
    const response = await fetch(`${API_BASE_URL}/status/${jobId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get status');
    }

    return response.json();
  },

  async getJobResult(jobId) {
    const response = await fetch(`${API_BASE_URL}/result/${jobId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get result');
    }

    return response.json();
  },

  getVideoUrl(jobId) {
    return `${API_BASE_URL}/video/${jobId}`;
  },

  async listJobs(options = {}) {
    const params = new URLSearchParams();
    if (options.status) params.append('status', options.status);
    if (options.limit) params.append('limit', options.limit.toString());

    const response = await fetch(`${API_BASE_URL}/jobs?${params}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to list jobs');
    }

    return response.json();
  },


  async deleteJob(jobId) {
    const response = await fetch(`${API_BASE_URL}/job/${jobId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to delete job');
    }

    return response.json();
  },


  async pollJobUntilComplete(jobId, onUpdate = null, interval = 2000) {
    while (true) {
      const status = await this.getJobStatus(jobId);

      if (onUpdate) {
        onUpdate(status);
      }

      if (status.status === 'completed' || status.status === 'failed') {
        return await this.getJobResult(jobId);
      }

      await new Promise(resolve => setTimeout(resolve, interval));
    }
  },
};

export default manimApi;
