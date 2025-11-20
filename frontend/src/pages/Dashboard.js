import React, { useState, useEffect, useCallback } from 'react';
import { taskService } from '../services/authService';
import TaskForm from '../components/TaskForm';
import Header from '../components/Header';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    page: 1,
    limit: 10
  });
  const [pagination, setPagination] = useState({});
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Define fetchTasks with useCallback to make it stable
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const response = await taskService.getTasks(filters);
      setTasks(response.data.tasks);
      setPagination({
        currentPage: response.data.currentPage,
        totalPages: response.data.totalPages,
        totalTasks: response.data.totalTasks
      });
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]); // Add filters as dependency

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]); // Now fetchTasks is stable and can be included in dependencies

  const handleCreateTask = async (taskData) => {
    try {
      await taskService.createTask(taskData);
      setShowForm(false);
      fetchTasks();
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleUpdateTask = async (taskData) => {
    try {
      await taskService.updateTask(editingTask._id, taskData);
      setEditingTask(null);
      fetchTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await taskService.deleteTask(taskId);
        fetchTasks();
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  if (loading && tasks.length === 0) {
    return (
      <div>
        <Header />
        <div style={styles.loading}>Loading...</div>
      </div>
    );
  }

  return (
    <div>
      <Header />
      
      <div style={styles.container}>
        <div style={styles.header}>
          <h2>Tasks</h2>
          <button 
            onClick={() => setShowForm(true)}
            style={styles.createBtn}
          >
            Create Task
          </button>
        </div>

        {/* Filters */}
        <div style={styles.filters}>
          <input
            type="text"
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            style={styles.searchInput}
          />
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={styles.select}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {/* Task Form Modal */}
        {(showForm || editingTask) && (
          <div style={styles.modal}>
            <div style={styles.modalContent}>
              <h3>{editingTask ? 'Edit Task' : 'Create Task'}</h3>
              <TaskForm
                task={editingTask}
                onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
                onCancel={() => {
                  setShowForm(false);
                  setEditingTask(null);
                }}
              />
            </div>
          </div>
        )}

        {/* Tasks List */}
        <div style={styles.tasksGrid}>
          {tasks.map(task => (
            <div key={task._id} style={styles.taskCard}>
              <h3 style={styles.taskTitle}>{task.title}</h3>
              <p style={styles.taskDescription}>{task.description}</p>
              <div style={styles.taskMeta}>
                <span style={{
                  ...styles.status,
                  ...styles[task.status]
                }}>
                  {task.status}
                </span>
                {user.role === 'admin' && (
                  <span style={styles.creator}>
                    Created by: {task.createdBy?.name}
                  </span>
                )}
                <span style={styles.date}>
                  {new Date(task.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div style={styles.taskActions}>
                <button
                  onClick={() => setEditingTask(task)}
                  style={styles.editBtn}
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteTask(task._id)}
                  style={styles.deleteBtn}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div style={styles.pagination}>
            <button
              disabled={filters.page === 1}
              onClick={() => handlePageChange(filters.page - 1)}
              style={styles.pageBtn}
            >
              Previous
            </button>
            
            <span style={styles.pageInfo}>
              Page {filters.page} of {pagination.totalPages}
            </span>
            
            <button
              disabled={filters.page === pagination.totalPages}
              onClick={() => handlePageChange(filters.page + 1)}
              style={styles.pageBtn}
            >
              Next
            </button>
          </div>
        )}

        {tasks.length === 0 && !loading && (
          <div style={styles.empty}>
            No tasks found. {user.role === 'admin' ? 'Users haven\'t created any tasks yet.' : 'Create your first task!'}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  createBtn: {
    padding: '0.75rem 1.5rem',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  filters: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
  },
  searchInput: {
    padding: '0.5rem',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '1rem',
    flex: 1,
  },
  select: {
    padding: '0.5rem',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '1rem',
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    padding: '2rem',
    borderRadius: '8px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '90vh',
    overflow: 'auto',
  },
  tasksGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  taskCard: {
    backgroundColor: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    border: '1px solid #e9ecef',
  },
  taskTitle: {
    margin: '0 0 1rem 0',
    color: '#495057',
    fontSize: '1.25rem',
  },
  taskDescription: {
    color: '#6c757d',
    marginBottom: '1rem',
    lineHeight: '1.5',
  },
  taskMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  status: {
    padding: '0.25rem 0.75rem',
    borderRadius: '20px',
    fontSize: '0.875rem',
    fontWeight: '500',
    textTransform: 'capitalize',
    alignSelf: 'flex-start',
  },
  pending: {
    backgroundColor: '#fff3cd',
    color: '#856404',
  },
  'in-progress': {
    backgroundColor: '#cce7ff',
    color: '#004085',
  },
  completed: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  creator: {
    fontSize: '0.875rem',
    color: '#6c757d',
  },
  date: {
    fontSize: '0.875rem',
    color: '#6c757d',
  },
  taskActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  editBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: '#ffc107',
    color: '#212529',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  deleteBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  pagination: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '1rem',
    marginTop: '2rem',
  },
  pageBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  pageInfo: {
    color: '#495057',
  },
  empty: {
    textAlign: 'center',
    color: '#6c757d',
    fontSize: '1.125rem',
    padding: '3rem',
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '200px',
    fontSize: '1.2rem',
    color: '#666',
  },
};

export default Dashboard;