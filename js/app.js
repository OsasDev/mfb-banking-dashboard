// Main application module
const app = (function() {
    let currentData = null;
    let isLoading = false;
    
    return {
        // Initialize application
        init: async function() {
            try {
                await this.checkAuth();
                await this.loadData();
                this.updateUI();
            } catch (error) {
                console.error('Initialization error:', error);
                this.showError('Failed to initialize dashboard');
            }
        },
        
        // Check authentication
        checkAuth: function() {
            const user = auth.getCurrentUser();
            if (!user) {
                window.location.href = '../login.html';
                throw new Error('Not authenticated');
            }
            
            const currentPage = window.location.pathname.split('/').pop();
            const requiredDashboard = currentPage.replace('.html', '');
            
            if (!auth.checkAccess(requiredDashboard)) {
                alert('You do not have access to this dashboard');
                window.location.href = '../index.html';
                throw new Error('Access denied');
            }
            
            return user;
        },
        
        // Load data from Google Sheets CSV
        loadData: async function() {
            if (isLoading) return;
            
            isLoading = true;
            this.showLoading();
            
            try {
                // Fetch data from CSV URLs
                currentData = await sheetsAPI.getData();
                
                // Update last refreshed time
                this.updateLastRefreshed();
                
                // Log data summary
                console.log('Data loaded:', {
                    transactions: currentData.transactions?.length || 0,
                    customers: currentData.customers?.length || 0,
                    loans: currentData.loans?.length || 0
                });
                
            } catch (error) {
                console.error('Error loading data:', error);
                this.showError('Failed to load data from Google Sheets. Please check your console for details.');
                throw error;
            } finally {
                isLoading = false;
                this.hideLoading();
            }
            
            return currentData;
        },
        
        // Refresh data
        refreshData: async function() {
            try {
                await sheetsAPI.refreshCache();
                currentData = await sheetsAPI.getData();
                this.updateLastRefreshed();
                this.showToast('Data refreshed successfully', 'success');
                return currentData;
            } catch (error) {
                console.error('Error refreshing data:', error);
                this.showToast('Failed to refresh data', 'error');
                throw error;
            }
        },
        
        // Get current data
        getData: function() {
            return currentData;
        },
        
        // Update UI elements
        updateUI: function() {
            // Update user info
            const user = auth.getCurrentUser();
            if (user) {
                const userElements = document.querySelectorAll('.user-info');
                userElements.forEach(el => {
                    el.textContent = user.email;
                });
                
                const roleElements = document.querySelectorAll('.user-role');
                roleElements.forEach(el => {
                    el.textContent = user.role.toUpperCase();
                });
            }
        },
        
        // Update last refreshed time
        updateLastRefreshed: function() {
            const elements = document.querySelectorAll('.last-refreshed');
            const now = new Date();
            const timeString = now.toLocaleTimeString();
            const dateString = now.toLocaleDateString();
            
            elements.forEach(el => {
                el.textContent = `Last updated: ${dateString} ${timeString}`;
                if (currentData && currentData.lastUpdated) {
                    el.title = `Data timestamp: ${currentData.lastUpdated}`;
                }
            });
        },
        
        // Show loading indicator
        showLoading: function() {
            const loadingElement = document.getElementById('loadingIndicator');
            if (loadingElement) {
                loadingElement.style.display = 'flex';
            }
            
            const contentElement = document.getElementById('dashboardContent');
            if (contentElement) {
                contentElement.style.display = 'none';
            }
        },
        
        // Hide loading indicator
        hideLoading: function() {
            const loadingElement = document.getElementById('loadingIndicator');
            if (loadingElement) {
                loadingElement.style.display = 'none';
            }
            
            const contentElement = document.getElementById('dashboardContent');
            if (contentElement) {
                contentElement.style.display = 'block';
            }
        },
        
        // Show error message
        showError: function(message) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'alert alert-danger alert-dismissible fade show';
            errorDiv.innerHTML = `
                <strong>Error:</strong> ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            const container = document.querySelector('.container-fluid') || document.querySelector('.container');
            if (container) {
                container.prepend(errorDiv);
            }
        },
        
        // Show toast notification
        showToast: function(message, type = 'info') {
            // Remove existing toasts
            const existingToasts = document.querySelectorAll('.toast-container');
            existingToasts.forEach(toast => toast.remove());
            
            // Create toast container
            const toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
            
            // Create toast
            const toast = document.createElement('div');
            toast.className = `toast align-items-center text-white bg-${type} border-0`;
            toast.setAttribute('role', 'alert');
            toast.setAttribute('aria-live', 'assertive');
            toast.setAttribute('aria-atomic', 'true');
            
            toast.innerHTML = `
                <div class="d-flex">
                    <div class="toast-body">
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                </div>
            `;
            
            toastContainer.appendChild(toast);
            document.body.appendChild(toastContainer);
            
            // Initialize and show toast
            const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
            bsToast.show();
            
            // Remove after hide
            toast.addEventListener('hidden.bs.toast', function() {
                toastContainer.remove();
            });
        },
        
        // Logout
        logout: function() {
            auth.logout();
        },
        
        // Export data
        exportData: function(format = 'csv') {
            if (!currentData || !currentData.transactions || currentData.transactions.length === 0) {
                this.showToast('No data to export', 'warning');
                return;
            }
            
            // Simple CSV export for transactions
            let csvContent = "data:text/csv;charset=utf-8,";
            
            // Add headers
            const headers = Object.keys(currentData.transactions[0] || {});
            csvContent += headers.join(",") + "\n";
            
            // Add data
            currentData.transactions.forEach(transaction => {
                const row = headers.map(header => {
                    const value = transaction[header] || '';
                    return `"${value.toString().replace(/"/g, '""')}"`;
                });
                csvContent += row.join(",") + "\n";
            });
            
            // Create download link
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `mfb_transactions_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showToast('Data exported successfully', 'success');
        }
    };
})();