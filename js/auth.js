// Authentication module
const auth = (function() {
    // User credentials database
    const users = {
        'ceo@paymfb.com': {
            password: 'CE0@2024PayMFB!',
            role: 'ceo',
            name: 'Chief Executive Officer',
            dashboard: 'ceo-coo'
        },
        'adenike.funke@paymfb.com': {
            password: 'C00@2024MFBP@y',
            role: 'coo',
            name: 'Chief Operating Officer',
            dashboard: 'ceo-coo'
        },
        'ruth.prayer@paymfb.com': {
            password: 'CF0$2024PayMFB',
            role: 'cfo',
            name: 'Chief Financial Officer',
            dashboard: 'cfo'
        },
        'tolu.aduragba@paymfb.com': {
            password: 'CServ1ce@MFB2024',
            role: 'customer-service',
            name: 'Tolu Aduragba',
            dashboard: 'customer-service'
        },
        'chinedu.abah@paymfb.com': {
            password: 'CServ2ce@MFB2024',
            role: 'customer-service',
            name: 'Chinedu Abah',
            dashboard: 'customer-service'
        },
        'mustapha.onoja@paymfb.com': {
            password: 'CServ3ce@MFB2024',
            role: 'customer-service',
            name: 'Mustapha Onoja',
            dashboard: 'customer-service'
        }
    };

    return {
        // Login function
        login: function(email, password, selectedDashboard) {
            email = email.toLowerCase().trim();
            
            // Check if user exists
            if (!users[email]) {
                return {
                    success: false,
                    message: 'Invalid email address'
                };
            }
            
            const user = users[email];
            
            // Check password
            if (password !== user.password) {
                return {
                    success: false,
                    message: 'Incorrect password'
                };
            }
            
            // Determine dashboard
            let dashboard = selectedDashboard;
            if (!dashboard) {
                dashboard = user.dashboard;
            }
            
            // Validate dashboard access
            if (dashboard !== user.dashboard && 
                !(dashboard === 'ceo-coo' && user.role === 'coo') &&
                !(dashboard === 'ceo-coo' && user.role === 'ceo')) {
                return {
                    success: false,
                    message: 'You do not have access to this dashboard'
                };
            }
            
            return {
                success: true,
                role: user.role,
                name: user.name,
                dashboard: dashboard,
                message: 'Login successful'
            };
        },
        
        // Check if user is logged in
        isLoggedIn: function() {
            return !!sessionStorage.getItem('mfb_user');
        },
        
        // Get current user
        getCurrentUser: function() {
            const email = sessionStorage.getItem('mfb_user');
            if (!email) return null;
            
            return {
                email: email,
                role: sessionStorage.getItem('mfb_role'),
                dashboard: sessionStorage.getItem('mfb_dashboard')
            };
        },
        
        // Logout
        logout: function() {
            sessionStorage.removeItem('mfb_user');
            sessionStorage.removeItem('mfb_role');
            sessionStorage.removeItem('mfb_dashboard');
            window.location.href = '../index.html';
        },
        
        // Check dashboard access
        checkAccess: function(requiredDashboard) {
            const user = this.getCurrentUser();
            if (!user) return false;
            
            if (user.dashboard === requiredDashboard) return true;
            if (requiredDashboard === 'ceo-coo' && (user.role === 'ceo' || user.role === 'coo')) return true;
            
            return false;
        },
        
        // Get all users (for demo purposes)
        getAllUsers: function() {
            return Object.keys(users).map(email => ({
                email: email,
                ...users[email]
            }));
        }
    };
})();